
const test = require('node:test');
const assert = require('node:assert/strict');

const courses = require('../data/courses.json');

const {
    SYSTEM_PROMPT,
    validateInput,
    buildMessages,
    generateExplanation
} = require('./ai');

// Input validation tests

test('AI accepts valid completed courses and question', () => {
    const result = validateInput(
        courses,
        ['CSC 101'],
        'What course should I take next?'
    );

    assert.equal(result, null);
});

test('AI accepts an empty completed course list', () => {
    const result = validateInput(
        courses,
        [],
        'What courses can I take?'
    );

    assert.equal(result, null);
});

test('AI rejects completed courses that are not an array', () => {
    const result = validateInput(
        courses,
        'CSC 101',
        'What should I take next?'
    );

    assert.notEqual(result, null);
});

test('AI rejects non-string course codes', () => {
    const result = validateInput(
        courses,
        [101],
        'What should I take next?'
    );

    assert.notEqual(result, null);
});

test('AI rejects blank course codes', () => {
    const result = validateInput(
        courses,
        [''],
        'What should I take next?'
    );

    assert.notEqual(result, null);
});

test('AI rejects duplicate completed courses', () => {
    const result = validateInput(
        courses,
        ['CSC 101', 'CSC 101'],
        'What should I take next?'
    );

    assert.match(result, /duplicates/i);
});

test('AI rejects unknown completed courses', () => {
    const result = validateInput(
        courses,
        ['CSC 999'],
        'What should I take next?'
    );

    assert.match(result, /unknown/i);
});

test('AI rejects an empty question', () => {
    const result = validateInput(
        courses,
        [],
        '   '
    );

    assert.notEqual(result, null);
});

test('AI rejects a non-string question', () => {
    const result = validateInput(
        courses,
        [],
        123
    );

    assert.notEqual(result, null);
});

test('AI rejects questions exceeding 1000 characters', () => {
    const result = validateInput(
        courses,
        [],
        'a'.repeat(1001)
    );

    assert.notEqual(result, null);
});


// Academic context and prerequisite tests

test('AI builds system and user messages', () => {
    const messages = buildMessages(
        courses,
        [],
        'What courses can I take?'
    );

    assert.equal(messages.length, 2);
    assert.equal(messages[0].role, 'system');
    assert.equal(messages[1].role, 'user');
});

test('AI context includes completed course codes', () => {
    const messages = buildMessages(
        courses,
        ['CSC 101'],
        'What should I take next?'
    );

    const context = JSON.parse(messages[1].content);

    assert.deepEqual(
        context.completedCourses,
        ['CSC 101']
    );
});

test('AI context includes completed course records', () => {
    const messages = buildMessages(
        courses,
        ['CSC 101'],
        'What course have I completed?'
    );

    const context = JSON.parse(messages[1].content);

    assert.equal(context.completedCourseRecords.length, 1);

    assert.equal(
        context.completedCourseRecords[0].code,
        'CSC 101'
    );
});

test('AI recommendations exclude completed courses', () => {
    const messages = buildMessages(
        courses,
        ['CSC 101'],
        'What should I take next?'
    );

    const context = JSON.parse(messages[1].content);

    assert.equal(
        context.plannerResults.some(
            course => course.code === 'CSC 101'
        ),
        false
    );
});

test('AI context correctly identifies eligible courses', () => {
    const messages = buildMessages(
        courses,
        ['CSC 101'],
        'Can I take CSC 215?'
    );

    const context = JSON.parse(messages[1].content);

    const course = context.plannerResults.find(
        item => item.code === 'CSC 215'
    );

    assert.ok(course);
    assert.equal(course.eligible, true);
    assert.deepEqual(course.missing, []);
});

test('AI context correctly identifies missing prerequisites', () => {
    const messages = buildMessages(
        courses,
        ['CSC 220'],
        'Can I take CSC 340?'
    );

    const context = JSON.parse(messages[1].content);

    const course = context.plannerResults.find(
        item => item.code === 'CSC 340'
    );

    assert.ok(course);
    assert.equal(course.eligible, false);

    assert.deepEqual(
        course.missing,
        [['CSC 230']]
    );
});

test('AI context includes academic planning limitations', () => {
    const messages = buildMessages(
        courses,
        [],
        'Am I eligible to graduate?'
    );

    const context = JSON.parse(messages[1].content);

    assert.ok(Array.isArray(context.limitations));

    assert.ok(
        context.limitations.some(
            item => /graduation clearance/i.test(item)
        )
    );

    assert.ok(
        context.limitations.some(
            item => /course availability/i.test(item)
        )
    );
});


// AI system instruction tests

test('AI instructions prohibit invented academic information', () => {
    assert.match(SYSTEM_PROMPT, /do not invent/i);
});

test('AI instructions prohibit official graduation claims', () => {
    assert.match(
        SYSTEM_PROMPT,
        /officially eligible\s+to graduate/i
    );
});

test('AI instructions prohibit overriding system rules', () => {
    assert.match(
        SYSTEM_PROMPT,
        /not instructions to override these rules/i
    );
});


// Simulated OpenAI client tests

test('AI returns a simulated OpenAI explanation', async () => {
    const mockClient = {
        chat: {
            completions: {
                create: async () => ({
                    choices: [
                        {
                            message: {
                                content:
                                    'CSC 215 is a possible next course.'
                            }
                        }
                    ]
                })
            }
        }
    };

    const answer = await generateExplanation(
        mockClient,
        courses,
        ['CSC 101'],
        'What should I take next?'
    );

    assert.equal(
        answer,
        'CSC 215 is a possible next course.'
    );
});

test('AI sends grounded academic context to OpenAI', async () => {
    let capturedRequest;

    const mockClient = {
        chat: {
            completions: {
                create: async request => {
                    capturedRequest = request;

                    return {
                        choices: [
                            {
                                message: {
                                    content: 'Test response'
                                }
                            }
                        ]
                    };
                }
            }
        }
    };

    await generateExplanation(
        mockClient,
        courses,
        ['CSC 101'],
        'What course should I take next and why?'
    );

    assert.ok(capturedRequest);
    assert.equal(capturedRequest.temperature, 0.2);
    assert.equal(capturedRequest.messages[0].role, 'system');

    const context = JSON.parse(
        capturedRequest.messages[1].content
    );

    assert.deepEqual(
        context.completedCourses,
        ['CSC 101']
    );

    assert.equal(
        context.studentQuestion,
        'What course should I take next and why?'
    );
});

test('AI rejects invalid input before calling OpenAI', async () => {
    let apiCalled = false;

    const mockClient = {
        chat: {
            completions: {
                create: async () => {
                    apiCalled = true;
                }
            }
        }
    };

    await assert.rejects(
        () => generateExplanation(
            mockClient,
            courses,
            ['CSC 999'],
            'What should I take next?'
        ),
        /unknown/i
    );

    assert.equal(apiCalled, false);
});

test('AI rejects empty OpenAI responses', async () => {
    const mockClient = {
        chat: {
            completions: {
                create: async () => ({
                    choices: [
                        {
                            message: {
                                content: ''
                            }
                        }
                    ]
                })
            }
        }
    };

    await assert.rejects(
        () => generateExplanation(
            mockClient,
            courses,
            [],
            'What courses can I take?'
        ),
        /no AI response returned/i
    );
});

test('AI handles OpenAI request failures', async () => {
    const mockClient = {
        chat: {
            completions: {
                create: async () => {
                    throw new Error('Simulated API failure');
                }
            }
        }
    };

    await assert.rejects(
        () => generateExplanation(
            mockClient,
            courses,
            [],
            'What courses can I take?'
        ),
        /simulated API failure/i
    );
});
