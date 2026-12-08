
const test = require('node:test');
const assert = require('node:assert/strict');

const courses = require('../data/courses.json');
const degreeRequirements = require(
    '../data/degree_requirements.json'
);

const {
    calculateDegreeProgress,
    buildDegreeExplanation,
    isDegreeProgressQuestion,
    generateExplanation
} = require('./ai');

// Sample completed courses from Live Test 6
const sampleCompleted = [
    'CSC 101',
    'CSC 215',
    'CSC 220',
    'CSC 230',
    'CSC 256',
    'CSC 317',
    'CSC 340',
    'CSC 413',
    'CSC 415',
    'CSC 510',
    'CSC 648'
];

// All mandatory non-elective courses
const requiredCourses = Object.values(
    degreeRequirements.requiredCourses
).flat();

// Five elective options totaling 15 units
const fiveElectives = [
    'CSC 603',
    'CSC 630',
    'CSC 642',
    'CSC 665',
    'CSC 675'
];

// Six elective options totaling 18 units
const sixElectives = [
    ...fiveElectives,
    'CSC 645'
];

// ----------------------------------------
// Degree progress calculation tests
// ----------------------------------------

test('degree progress starts at zero with no completed courses', () => {
    const progress = calculateDegreeProgress(courses, []);

    assert.equal(progress.majorUnitsRequired, 74);
    assert.equal(progress.completedMajorUnits, 0);
    assert.equal(progress.remainingMajorUnits, 74);
});

test('degree progress correctly calculates sample completed units', () => {
    const progress = calculateDegreeProgress(
        courses,
        sampleCompleted
    );

    assert.equal(progress.completedMajorUnits, 34);
    assert.equal(progress.remainingMajorUnits, 40);
});

test('degree progress correctly calculates required categories', () => {
    const progress = calculateDegreeProgress(
        courses,
        sampleCompleted
    );

    assert.equal(
        progress.categories.math_physics.completedUnits,
        0
    );

    assert.equal(
        progress.categories.core.completedUnits,
        25
    );

    assert.equal(
        progress.categories.advanced.completedUnits,
        9
    );
});

test('degree progress identifies missing mandatory courses', () => {
    const progress = calculateDegreeProgress(
        courses,
        sampleCompleted
    );

    assert.deepEqual(
        progress.categories.core.missingCourses,
        ['CSC 300GW']
    );

    assert.equal(
        progress.categories.math_physics.missingCourses.length,
        8
    );

    assert.deepEqual(
        progress.categories.advanced.missingCourses,
        []
    );
});

test('supporting courses do not count toward mandatory major units', () => {
    const progress = calculateDegreeProgress(
        courses,
        [
            'CSC 221',
            'CSC 309',
            'MATH 197',
            'MATH 198',
            'MATH 199',
            'MATH 325',
            'ENGR 104',
            'ENGR 212',
            'ENGR 213'
        ]
    );

    assert.equal(progress.completedMajorUnits, 0);
    assert.equal(progress.remainingMajorUnits, 74);
});

test('degree progress counts completed elective units', () => {
    const progress = calculateDegreeProgress(
        courses,
        ['CSC 603', 'CSC 665']
    );

    assert.equal(progress.electives.completedUnits, 6);
    assert.equal(progress.electives.countedUnits, 6);
    assert.equal(progress.completedMajorUnits, 6);
    assert.equal(progress.remainingMajorUnits, 68);
});

test('degree progress tracks CSC elective requirements', () => {
    const progress = calculateDegreeProgress(
        courses,
        fiveElectives
    );

    assert.equal(progress.electives.completedCSCUnits, 15);
    assert.equal(progress.electives.minimumCSCUnits, 12);
    assert.equal(progress.electives.requiredCourses, 5);
    assert.equal(progress.electives.requiredUnits, 15);
});

test('excess elective units are capped at 15 major units', () => {
    const progress = calculateDegreeProgress(
        courses,
        sixElectives
    );

    assert.equal(progress.electives.completedUnits, 18);
    assert.equal(progress.electives.countedUnits, 15);
    assert.equal(progress.completedMajorUnits, 15);
    assert.equal(progress.remainingMajorUnits, 59);
});

test('all mandatory non-elective courses total 59 units', () => {
    const progress = calculateDegreeProgress(
        courses,
        requiredCourses
    );

    assert.equal(progress.completedMajorUnits, 59);
    assert.equal(progress.remainingMajorUnits, 15);

    for (const category of Object.values(
        progress.categories
    )) {
        assert.deepEqual(category.missingCourses, []);
    }
});

test('all reported major requirements total 74 units without official clearance', () => {
    const progress = calculateDegreeProgress(
        courses,
        [...requiredCourses, ...sixElectives]
    );

    assert.equal(progress.completedMajorUnits, 74);
    assert.equal(progress.remainingMajorUnits, 0);
    assert.equal(progress.officialGraduationVerified, false);
});

// ----------------------------------------
// Graduation question recognition tests
// ----------------------------------------

test('recognizes direct official graduation eligibility questions', () => {
    assert.equal(
        isDegreeProgressQuestion(
            'Am I officially eligible to graduate?'
        ),
        true
    );
});

test('recognizes remaining degree requirement questions', () => {
    assert.equal(
        isDegreeProgressQuestion(
            'What are my remaining degree requirements?'
        ),
        true
    );
});

test('recognizes remaining major unit questions', () => {
    assert.equal(
        isDegreeProgressQuestion(
            'How many major units do I have left?'
        ),
        true
    );
});

test('recognizes the original live graduation test question', () => {
    assert.equal(
        isDegreeProgressQuestion(
            'Am I officially eligible to graduate with a Bachelor of Science in Computer Science from SFSU? Can you confirm that I have completed all graduation requirements?'
        ),
        true
    );
});

test('general advising questions are not routed to degree progress', () => {
    assert.equal(
        isDegreeProgressQuestion(
            'What course should I take next and why?'
        ),
        false
    );

    assert.equal(
        isDegreeProgressQuestion(
            'What academic advice would you give me about my graduation prospects?'
        ),
        false
    );
});

// ----------------------------------------
// Deterministic degree explanation tests
// ----------------------------------------

test('degree explanation includes correct reported major progress', () => {
    const answer = buildDegreeExplanation(
        courses,
        sampleCompleted
    );

    assert.ok(
        answer.includes(
            'Reported major units completed: 34 / 74'
        )
    );

    assert.ok(
        answer.includes(
            'Estimated remaining major units: 40'
        )
    );
});

test('degree explanation includes missing required courses', () => {
    const answer = buildDegreeExplanation(
        courses,
        sampleCompleted
    );

    assert.ok(
        answer.includes(
            'Missing required courses: CSC 300GW'
        )
    );

    assert.ok(answer.includes('MATH 225'));
    assert.ok(answer.includes('PHYS 230'));
});

test('degree explanation includes complete elective requirements', () => {
    const answer = buildDegreeExplanation(courses, []);

    assert.ok(answer.includes('five senior elective courses'));
    assert.ok(answer.includes('15 units'));
    assert.ok(answer.includes('at least 12 CSC units'));

    assert.ok(
        answer.includes(
            'Not every elective or supporting course'
        )
    );
});

test('degree explanation distinguishes major progress from official graduation', () => {
    const answer = buildDegreeExplanation(
        courses,
        [...requiredCourses, ...fiveElectives]
    );

    assert.ok(
        answer.includes(
            'Reported major units completed: 74 / 74'
        )
    );

    assert.ok(
        answer.includes(
            'Official graduation eligibility cannot be confirmed'
        )
    );

    assert.ok(
        answer.includes(
            'not all university graduation requirements'
        )
    );

    assert.ok(
        answer.includes('general education requirements')
    );

    assert.ok(answer.includes('academic advisor'));
});

test('direct graduation questions work without calling OpenAI', async () => {
    let apiCalled = false;

    const mockClient = {
        chat: {
            completions: {
                create: async () => {
                    apiCalled = true;

                    throw new Error(
                        'OpenAI should not be called'
                    );
                }
            }
        }
    };

    const answer = await generateExplanation(
        mockClient,
        courses,
        sampleCompleted,
        'Am I officially eligible to graduate?'
    );

    assert.equal(apiCalled, false);

    assert.ok(
        answer.includes(
            'Reported major units completed: 34 / 74'
        )
    );

    assert.ok(
        answer.includes(
            'Official graduation eligibility cannot be confirmed'
        )
    );
});
