
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('./server');
const testCourses = require('./test-courses.json');
const app = createApp(testCourses);
// Start a temporary server for each test request.
// This won't interfere with our regular server on port 3005.
async function sendPlanRequest(body, endpoint = '/api/plan') {
  const server = app.listen(0);

  try {
    const address = server.address();
    const response = await fetch(
      `http://127.0.0.1:${address.port}${endpoint}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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

test('API generates a valid semester plan', async () => {
  const result = await sendPlanRequest({
    completed: ['DEMO 101'],
    maxClasses: 3,
    maxUnits: 12
  });

  assert.equal(result.status, 200);
  assert.equal(result.data.totalClasses, 1);
  assert.equal(result.data.courses[0].code, 'DEMO 201');
});

test('API rejects unknown courses', async () => {
  const result = await sendPlanRequest({
    completed: ['FAKE 999']
  });

  assert.equal(result.status, 400);
  assert.deepEqual(result.data.unknownCourses, ['FAKE 999']);
});

test('API rejects duplicate courses', async () => {
  const result = await sendPlanRequest({
    completed: ['DEMO 101', 'DEMO 101']
  });

  assert.equal(result.status, 400);
});

test('API rejects invalid semester limits', async () => {
  const result = await sendPlanRequest({
    completed: [],
    maxClasses: -2
  });

  assert.equal(result.status, 400);
});


test('API generates a valid multi-semester plan', async () => {
  const result = await sendPlanRequest({
    completed: [],
    maxClasses: 4,
    maxUnits: 12,
    maxSemesters: 8
  }, '/api/graduation-plan');

  assert.equal(result.status, 200);
  assert.equal(result.data.estimatedSemesters, 3);
  assert.equal(result.data.totalUnits, 9);
  assert.equal(result.data.totalCourses, 3);
  assert.equal(result.data.allCoursesPlanned, true);
});

test('graduation API accounts for completed courses', async () => {
  const result = await sendPlanRequest({
    completed: ['DEMO 101']
  }, '/api/graduation-plan');

  assert.equal(result.status, 200);
  assert.equal(result.data.estimatedSemesters, 2);
  assert.equal(result.data.totalCourses, 2);
  assert.equal(result.data.semesters[0].courses[0].code, 'DEMO 201');
});

test('graduation API rejects unknown courses', async () => {
  const result = await sendPlanRequest({
    completed: ['FAKE 999']
  }, '/api/graduation-plan');

  assert.equal(result.status, 400);
  assert.deepEqual(result.data.unknownCourses, ['FAKE 999']);
});

test('graduation API rejects duplicate courses', async () => {
  const result = await sendPlanRequest({
    completed: ['DEMO 101', 'DEMO 101']
  }, '/api/graduation-plan');

  assert.equal(result.status, 400);
});

test('graduation API rejects invalid semester limits', async () => {
  const result = await sendPlanRequest({
    completed: [],
    maxSemesters: 0
  }, '/api/graduation-plan');

  assert.equal(result.status, 400);
});

test('graduation API handles incomplete plans', async () => {
  const result = await sendPlanRequest({
    completed: [],
    maxSemesters: 1
  }, '/api/graduation-plan');

  assert.equal(result.status, 200);
  assert.equal(result.data.allCoursesPlanned, false);
  assert.equal(result.data.stopReason, 'semester_limit');
  assert.equal(result.data.remainingCourses.length, 2);
});

test('graduation API rejects invalid completed course input', async () => {
  const result = await sendPlanRequest({
    completed: 'DEMO 101'
  }, '/api/graduation-plan');

  assert.equal(result.status, 400);
});
