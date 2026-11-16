const test=require('node:test');const assert=require('node:assert/strict');const {eligible,recommend}=require('./planner');
test('no prerequisites',()=>assert.equal(eligible({prerequisites:[]},[]),true));
test('missing prerequisites',()=>assert.equal(eligible({prerequisites:[['A']]},[]),false));
test('alternative prerequisites',()=>assert.equal(eligible({prerequisites:[['A','B']]},['B']),true));
test('completed courses are excluded',()=>assert.equal(recommend([{code:'A',prerequisites:[]}],['A']).length,0));

const { planSemester } = require("./planner");

// Sample courses just for testing.
const testCourses = [
  { code: "CSC 101", units: 3, prerequisites: [] },
  { code: "CSC 201", units: 3, prerequisites: [["CSC 101"]] },
  { code: "CSC 301", units: 4, prerequisites: [["CSC 201"]] },
  { code: "CSC 401", units: 3, prerequisites: [] }
];

test("does not recommend completed courses", () => {
  const plan = planSemester(testCourses, ["CSC 101"]);

  const codes = plan.courses.map(course => course.code);

  assert.ok(!codes.includes("CSC 101"));
});

test("does not recommend courses with missing prerequisites", () => {
  const plan = planSemester(testCourses, ["CSC 101"]);

  const codes = plan.courses.map(course => course.code);

  assert.ok(!codes.includes("CSC 301"));
});

test("respects the maximum number of classes", () => {
  const plan = planSemester(testCourses, ["CSC 101"], 1, 12);

  assert.equal(plan.totalClasses, 1);
});

test("respects the maximum number of units", () => {
  const plan = planSemester(testCourses, ["CSC 101"], 4, 3);

  assert.ok(plan.totalUnits <= 3);
});

test("calculates the total units correctly", () => {
  const plan = planSemester(testCourses, ["CSC 101"], 4, 12);

  assert.equal(plan.totalUnits, 6);
});


const { countUnlockedCourses } = require("./planner");

// These are fictional courses used only for testing.
const priorityCourses = [
  { code: "A", units: 3, prerequisites: [] },
  { code: "B", units: 3, prerequisites: [] },
  { code: "C", units: 3, prerequisites: [["A"]] },
  { code: "D", units: 3, prerequisites: [["A"]] },
  { code: "E", units: 3, prerequisites: [["A"], ["B"]] }
];

test("counts newly unlocked courses correctly", () => {
  const count = countUnlockedCourses(priorityCourses[0], priorityCourses, []);

  assert.equal(count, 2);
});

test("prioritizes courses that unlock more classes", () => {
  const plan = planSemester(priorityCourses, [], 1, 3);

  assert.equal(plan.courses[0].code, "A");
  assert.equal(plan.courses[0].unlocks, 2);
});

test("does not count courses that are already eligible", () => {
  const courses = [
    { code: "A", units: 3, prerequisites: [] },
    { code: "B", units: 3, prerequisites: [] }
  ];

  assert.equal(countUnlockedCourses(courses[0], courses, []), 0);
});


const { countFutureCourses } = require('./planner');

test('counts courses across multiple prerequisite levels', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [] },
    { code: 'B', units: 3, prerequisites: [['A']] },
    { code: 'C', units: 3, prerequisites: [['B']] },
    { code: 'D', units: 3, prerequisites: [['C']] }
  ];

  assert.equal(countFutureCourses(courses[0], courses, []), 3);
});

test('prioritizes courses with longer prerequisite chains', () => {
  const courses = [
    { code: 'X', units: 3, prerequisites: [] },
    { code: 'Y', units: 3, prerequisites: [['X']] },
    { code: 'A', units: 3, prerequisites: [] },
    { code: 'B', units: 3, prerequisites: [['A']] },
    { code: 'C', units: 3, prerequisites: [['B']] },
    { code: 'D', units: 3, prerequisites: [['C']] }
  ];

  const plan = planSemester(courses, [], 1, 3);

  assert.equal(plan.courses[0].code, 'A');
  assert.equal(plan.courses[0].futureCourses, 3);
});

test('does not count already completed courses', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [] },
    { code: 'B', units: 3, prerequisites: [['A']] },
    { code: 'C', units: 3, prerequisites: [['B']] }
  ];

  assert.equal(countFutureCourses(courses[1], courses, ['A']), 1);
});

test('does not overcount alternative prerequisite paths', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [] },
    { code: 'B', units: 3, prerequisites: [] },
    { code: 'C', units: 3, prerequisites: [['A', 'B']] },
    { code: 'D', units: 3, prerequisites: [['C']] }
  ];

  // C and D can also be reached through B.
  // A should not get credit for being the only path.
  const score = countFutureCourses(courses[0], courses, []);

  assert.equal(score, 0);
});
