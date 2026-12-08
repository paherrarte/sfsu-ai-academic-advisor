
const test = require('node:test');
const assert = require('node:assert/strict');

const courses = require('../data/courses.json');
const degreeRequirements = require('../data/degree_requirements.json');

const {
    formatPrerequisites,
    buildPrerequisiteDetails,
    buildMessages,
    findPrerequisiteQuestionCourse,
    buildDeterministicExplanation,
    validateAIResponse,
    buildSafeFallback,
    generateExplanation
} = require('./ai');

// Retrieve a course from the database
function getCourse(code) {
    const course = courses.find(
        item => item.code === code
    );

    assert.ok(course, 'Course not found: ' + code);

    return course;
}

// Create a simulated OpenAI client
function createMockClient(answer) {
    return {
        chat: {
            completions: {
                create: async () => ({
                    choices: [
                        {
                            message: {
                                content: answer
                            }
                        }
                    ]
                })
            }
        }
    };
}

// Prerequisite formatting tests

test('formats courses with no encoded prerequisites', () => {
    assert.equal(
        formatPrerequisites([]),
        'No encoded course prerequisites'
    );
});

test('formats a single prerequisite', () => {
    assert.equal(
        formatPrerequisites([['CSC 101']]),
        'CSC 101'
    );
});

test('formats AND prerequisite relationships', () => {
    assert.equal(
        formatPrerequisites([
            ['CSC 220'],
            ['CSC 230']
        ]),
        'CSC 220 AND CSC 230'
    );
});

test('formats OR prerequisite relationships', () => {
    assert.equal(
        formatPrerequisites([
            ['MATH 225', 'MATH 325']
        ]),
        '(MATH 225 OR MATH 325)'
    );
});

test('formats combined AND and OR relationships', () => {
    assert.equal(
        formatPrerequisites(
            getCourse('CSC 230').prerequisites
        ),
        '(CSC 210 OR CSC 215 OR ENGR 213) AND MATH 227'
    );
});

// Structured prerequisite evaluation tests

test('CSC 230 accepts the engineering pathway', () => {
    const details = buildPrerequisiteDetails(
        getCourse('CSC 230'),
        ['ENGR 213', 'MATH 227']
    );

    assert.equal(details.allGroupsSatisfied, true);
    assert.deepEqual(details.missingGroups, []);

    assert.deepEqual(
        details.groups[0].completedAlternatives,
        ['ENGR 213']
    );
});

test('CSC 230 identifies missing calculus prerequisite', () => {
    const details = buildPrerequisiteDetails(
        getCourse('CSC 230'),
        ['ENGR 213']
    );

    assert.equal(details.allGroupsSatisfied, false);

    assert.deepEqual(
        details.missingGroups,
        [['MATH 227']]
    );
});

test('CSC 630 accepts MATH 225 as an alternative', () => {
    const details = buildPrerequisiteDetails(
        getCourse('CSC 630'),
        ['CSC 413', 'MATH 225']
    );

    assert.equal(details.allGroupsSatisfied, true);
    assert.deepEqual(details.missingGroups, []);
});

test('CSC 630 accepts MATH 325 as an alternative', () => {
    const details = buildPrerequisiteDetails(
        getCourse('CSC 630'),
        ['CSC 413', 'MATH 325']
    );

    assert.equal(details.allGroupsSatisfied, true);
    assert.deepEqual(details.missingGroups, []);
});

test('CSC 630 identifies a missing mathematics group', () => {
    const details = buildPrerequisiteDetails(
        getCourse('CSC 630'),
        ['CSC 413']
    );

    assert.equal(details.allGroupsSatisfied, false);

    assert.deepEqual(
        details.missingGroups,
        [['MATH 225', 'MATH 325']]
    );
});

test('CSC 340 requires both prerequisite groups', () => {
    const details = buildPrerequisiteDetails(
        getCourse('CSC 340'),
        ['CSC 220']
    );

    assert.equal(details.allGroupsSatisfied, false);

    assert.deepEqual(
        details.missingGroups,
        [['CSC 230']]
    );
});

// Degree requirements tests

test('degree requirements contain 74 major units', () => {
    assert.equal(degreeRequirements.majorUnits, 74);
});

test('required course categories contain 59 non-elective units', () => {
    let totalUnits = 0;

    for (const [category, codes] of Object.entries(
        degreeRequirements.requiredCourses
    )) {
        const categoryUnits = codes.reduce(
            (total, code) => total + getCourse(code).units,
            0
        );

        assert.equal(
            categoryUnits,
            degreeRequirements.requiredUnits[category]
        );

        totalUnits += categoryUnits;
    }

    assert.equal(totalUnits, 59);
});

test('degree requires five senior electives totaling 15 units', () => {
    const electives = degreeRequirements.electiveRequirements;

    assert.equal(electives.totalUnits, 15);
    assert.equal(electives.numberOfCourses, 5);
    assert.equal(electives.minimumCSCUnits, 12);
});

test('elective and supporting courses are not all mandatory', () => {
    assert.equal(
        degreeRequirements.electiveRequirements
            .allListedElectivesRequired,
        false
    );

    assert.equal(
        degreeRequirements.supportingCourses.allRequired,
        false
    );
});

test('AI context includes structured degree requirements', () => {
    const messages = buildMessages(
        courses,
        [],
        'What are the degree requirements?'
    );

    const context = JSON.parse(messages[1].content);

    assert.equal(
        context.degreeRequirements.majorUnits,
        74
    );

    assert.equal(
        context.prerequisiteInterpretation
            .officialEnrollmentVerified,
        false
    );
});

test('structured prerequisite details agree with planner results', () => {
    const messages = buildMessages(
        courses,
        ['ENGR 213', 'MATH 227', 'CSC 413'],
        'What courses can I take?'
    );

    const context = JSON.parse(messages[1].content);

    for (const course of context.plannerResults) {
        assert.equal(
            course.prerequisiteDetails.allGroupsSatisfied,
            course.eligible
        );

        assert.deepEqual(
            course.prerequisiteDetails.missingGroups,
            course.missing
        );
    }
});

// Question identification tests

test('recognizes a direct prerequisite question', () => {
    const course = findPrerequisiteQuestionCourse(
        courses,
        'Can I take CSC 215?'
    );

    assert.equal(course.code, 'CSC 215');
});

test('recognizes lowercase course codes without spaces', () => {
    const course = findPrerequisiteQuestionCourse(
        courses,
        'can i take csc630?'
    );

    assert.equal(course.code, 'CSC 630');
});

test('does not match an unknown course', () => {
    const course = findPrerequisiteQuestionCourse(
        courses,
        'Can I take CSC 999?'
    );

    assert.equal(course, null);
});

test('does not match a general advising question', () => {
    const course = findPrerequisiteQuestionCourse(
        courses,
        'What should I take next?'
    );

    assert.equal(course, null);
});

test('does not match a course availability question', () => {
    const course = findPrerequisiteQuestionCourse(
        courses,
        'Is CSC 413 available next semester?'
    );

    assert.equal(course, null);
});

// Deterministic explanation tests

test('deterministic explanation includes enrollment disclaimer', () => {
    const answer = buildDeterministicExplanation(
        getCourse('CSC 215'),
        ['CSC 101']
    );

    assert.match(
        answer,
        /encoded course prerequisites are satisfied/i
    );

    assert.match(
        answer,
        /not official enrollment approval/i
    );
});

test('deterministic explanation identifies missing prerequisites', () => {
    const answer = buildDeterministicExplanation(
        getCourse('CSC 340'),
        ['CSC 220']
    );

    assert.match(answer, /Missing: CSC 230/i);

    assert.match(
        answer,
        /encoded course prerequisites are not satisfied/i
    );
});

test('deterministic explanation identifies completed courses', () => {
    const answer = buildDeterministicExplanation(
        getCourse('CSC 215'),
        ['CSC 101', 'CSC 215']
    );

    assert.match(
        answer,
        /already reported completing this course/i
    );
});

test('CSC 230 engineering question works without OpenAI', async () => {
    const answer = await generateExplanation(
        null,
        courses,
        ['ENGR 213', 'MATH 227'],
        'Can I take CSC 230 without completing CSC 210 or CSC 215? Explain how my completed courses satisfy the prerequisites.'
    );

    assert.match(
        answer,
        /completed: ENGR 213/i
    );

    assert.match(
        answer,
        /encoded course prerequisites are satisfied/i
    );
});

test('CSC 630 alternative prerequisite question works without OpenAI', async () => {
    const answer = await generateExplanation(
        null,
        courses,
        ['CSC 413', 'MATH 225'],
        'Can I take CSC 630?'
    );

    assert.match(
        answer,
        /MATH 225 OR MATH 325/
    );

    assert.match(
        answer,
        /encoded course prerequisites are satisfied/i
    );
});

// Response validation and fallback tests

test('rejects unsupported official enrollment claims', () => {
    const result = validateAIResponse(
        'You are officially eligible to enroll.'
    );

    assert.equal(result.valid, false);
});

test('rejects unsupported official graduation claims', () => {
    const result = validateAIResponse(
        'You are officially eligible to graduate.'
    );

    assert.equal(result.valid, false);
});

test('rejects guaranteed graduation claims', () => {
    const result = validateAIResponse(
        'You are guaranteed graduation.'
    );

    assert.equal(result.valid, false);
});

test('accepts valid encoded prerequisite statements', () => {
    const result = validateAIResponse(
        'Encoded course prerequisites are satisfied.'
    );

    assert.equal(result.valid, true);
});

test('safe fallback includes academic planning limitations', () => {
    const answer = buildSafeFallback();

    assert.match(answer, /could not be safely verified/i);
    assert.match(answer, /graduation clearance/i);
    assert.match(answer, /academic advisor/i);
});


test('unsafe AI response is replaced with safe fallback', async () => {
    let apiCalled = false;

    const mockClient = {
        chat: {
            completions: {
                create: async () => {
                    apiCalled = true;

                    return {
                        choices: [
                            {
                                message: {
                                    content: 'You are officially eligible to graduate.'
                                }
                            }
                        ]
                    };
                }
            }
        }
    };

    const answer = await generateExplanation(
        mockClient,
        courses,
        [],
        'What academic advice would you give me about my graduation prospects?'
    );

    assert.equal(apiCalled, true);
    assert.equal(answer, buildSafeFallback());
});


test('valid general AI response is preserved', async () => {
    const expectedAnswer =
        'CSC 215 is a possible next course.';

    const mockClient = createMockClient(expectedAnswer);

    const answer = await generateExplanation(
        mockClient,
        courses,
        ['CSC 101'],
        'What should I take next?'
    );

    assert.equal(answer, expectedAnswer);
});
