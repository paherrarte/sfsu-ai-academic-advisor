
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./server');
const testCourses = require('./test-courses.json');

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

// Start a temporary server for each AI endpoint test
async function sendExplainRequest(body, options = {}) {
    const app = createApp(testCourses, options);
    const server = app.listen(0);

    try {
        const address = server.address();

        const response = await fetch(
            `http://127.0.0.1:${address.port}/api/explain`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(body)
            }
        );

        return {
            status: response.status,
            data: await response.json()
        };

    } finally {
        await new Promise(resolve => server.close(resolve));
    }
}

// Test successful AI explanation
test('AI API returns a valid explanation', async () => {
    const answer = 'DEMO 201 is a possible next course.';

    const result = await sendExplainRequest({
        completed: ['DEMO 101'],
        question: 'What course should I take next?'
    }, {
        aiClient: createMockClient(answer)
    });

    assert.equal(result.status, 200);
    assert.equal(result.data.answer, answer);
});

// Test missing API key
test('AI API handles a missing API key', async () => {
    const originalKey = process.env.OPENAI_API_KEY;

    delete process.env.OPENAI_API_KEY;

    try {
        const result = await sendExplainRequest({
            completed: ['DEMO 101'],
            question: 'What course should I take next?'
        });

        assert.equal(result.status, 503);
        assert.match(result.data.error, /not configured/i);

    } finally {
        if (originalKey === undefined) {
            delete process.env.OPENAI_API_KEY;
        } else {
            process.env.OPENAI_API_KEY = originalKey;
        }
    }
});

// Test unknown completed courses
test('AI API rejects unknown courses', async () => {
    const result = await sendExplainRequest({
        completed: ['FAKE 999'],
        question: 'What course should I take next?'
    });

    assert.equal(result.status, 400);
    assert.match(result.data.error, /unknown/i);
});

// Test duplicate completed courses
test('AI API rejects duplicate courses', async () => {
    const result = await sendExplainRequest({
        completed: ['DEMO 101', 'DEMO 101'],
        question: 'What course should I take next?'
    });

    assert.equal(result.status, 400);
    assert.match(result.data.error, /duplicates/i);
});

// Test invalid completed course list
test('AI API rejects invalid completed course input', async () => {
    const result = await sendExplainRequest({
        completed: 'DEMO 101',
        question: 'What course should I take next?'
    });

    assert.equal(result.status, 400);
    assert.match(result.data.error, /array/i);
});

// Test empty question
test('AI API rejects an empty question', async () => {
    const result = await sendExplainRequest({
        completed: ['DEMO 101'],
        question: ''
    });

    assert.equal(result.status, 400);
    assert.match(result.data.error, /provide a question/i);
});

// Test question length limit
test('AI API rejects excessively long questions', async () => {
    const result = await sendExplainRequest({
        completed: ['DEMO 101'],
        question: 'a'.repeat(1001)
    });

    assert.equal(result.status, 400);
    assert.match(result.data.error, /1000/);
});

// Test missing request fields
test('AI API rejects missing request fields', async () => {
    const result = await sendExplainRequest({});

    assert.equal(result.status, 400);
    assert.equal(typeof result.data.error, 'string');
});

// Test empty completed course list
test('AI API accepts an empty completed course list', async () => {
    const answer = 'DEMO 101 is a possible starting course.';

    const result = await sendExplainRequest({
        completed: [],
        question: 'Where should I start?'
    }, {
        aiClient: createMockClient(answer)
    });

    assert.equal(result.status, 200);
    assert.equal(result.data.answer, answer);
});

// Test OpenAI request failure
test('AI API handles OpenAI request failures', async () => {
    const failingClient = {
        chat: {
            completions: {
                create: async () => {
                    throw new Error('Simulated API failure');
                }
            }
        }
    };

    const result = await sendExplainRequest({
        completed: ['DEMO 101'],
        question: 'What course should I take next?'
    }, {
        aiClient: failingClient
    });

    assert.equal(result.status, 502);
    assert.match(result.data.error, /AI request failed/i);
});

// Test empty OpenAI response
test('AI API handles empty OpenAI responses', async () => {
    const result = await sendExplainRequest({
        completed: ['DEMO 101'],
        question: 'What course should I take next?'
    }, {
        aiClient: createMockClient('')
    });

    assert.equal(result.status, 502);
    assert.match(result.data.error, /AI request failed/i);
});

// Verify invalid requests never reach OpenAI
test('AI API rejects invalid input before calling OpenAI', async () => {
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
                                    content: 'Unexpected response'
                                }
                            }
                        ]
                    };
                }
            }
        }
    };

    const result = await sendExplainRequest({
        completed: ['FAKE 999'],
        question: 'What course should I take next?'
    }, {
        aiClient: mockClient
    });

    assert.equal(result.status, 400);
    assert.equal(apiCalled, false);
});
