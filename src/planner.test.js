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


const { planGraduation } = require('./planner');

const graduationCourses = [
  { code: 'A', units: 3, prerequisites: [] },
  { code: 'B', units: 3, prerequisites: [['A']] },
  { code: 'C', units: 3, prerequisites: [['B']] }
];

test('generates a multi-semester plan in prerequisite order', () => {
  const plan = planGraduation(graduationCourses, []);

  assert.equal(plan.estimatedSemesters, 3);
  assert.equal(plan.semesters[0].courses[0].code, 'A');
  assert.equal(plan.semesters[1].courses[0].code, 'B');
  assert.equal(plan.semesters[2].courses[0].code, 'C');
  assert.equal(plan.allCoursesPlanned, true);
  assert.equal(plan.totalUnits, 9);
  assert.equal(plan.totalCourses, 3);
});

test('accounts for previously completed courses', () => {
  const plan = planGraduation(graduationCourses, ['A']);

  assert.equal(plan.estimatedSemesters, 2);
  assert.equal(plan.totalUnits, 6);
  assert.equal(plan.semesters[0].courses[0].code, 'B');
});

test('respects the maximum number of semesters', () => {
  const plan = planGraduation(graduationCourses, [], 4, 12, 1);

  assert.equal(plan.estimatedSemesters, 1);
  assert.equal(plan.allCoursesPlanned, false);
  assert.equal(plan.stopReason, 'semester_limit');
  assert.equal(plan.remainingCourses.length, 2);
});

test('stops safely when prerequisites are circular', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [['B']] },
    { code: 'B', units: 3, prerequisites: [['A']] }
  ];

  const plan = planGraduation(courses, []);

  assert.equal(plan.estimatedSemesters, 0);
  assert.equal(plan.stopReason, 'blocked');
  assert.equal(plan.allCoursesPlanned, false);
  assert.equal(plan.remainingCourses.length, 2);
});

test('returns an empty plan when all courses are completed', () => {
  const plan = planGraduation(
    graduationCourses, ['A', 'B', 'C']
  );

  assert.equal(plan.estimatedSemesters, 0);
  assert.equal(plan.allCoursesPlanned, true);
  assert.equal(plan.stopReason, 'completed');
});

test('respects class and unit limits across semesters', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [] },
    { code: 'B', units: 3, prerequisites: [] },
    { code: 'C', units: 3, prerequisites: [] },
    { code: 'D', units: 3, prerequisites: [] }
  ];

  const plan = planGraduation(courses, [], 2, 6);

  assert.equal(plan.estimatedSemesters, 2);
  assert.equal(plan.allCoursesPlanned, true);

  for (const semester of plan.semesters) {
    assert.ok(semester.totalClasses <= 2);
    assert.ok(semester.totalUnits <= 6);
  }
});


test('identifies prerequisites missing from the dataset', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [['X']] }
  ];

  const plan = planGraduation(courses, []);

  assert.equal(plan.stopReason, 'blocked');
  assert.equal(
    plan.remainingCourses[0].reason,
    'Prerequisites missing from course dataset'
  );
  assert.deepEqual(
    plan.remainingCourses[0].externalPrerequisites,
    ['X']
  );
});

test('identifies courses exceeding the unit limit', () => {
  const courses = [
    { code: 'A', units: 5, prerequisites: [] }
  ];

  const plan = planGraduation(courses, [], 4, 3);

  assert.equal(plan.stopReason, 'blocked');
  assert.equal(
    plan.remainingCourses[0].reason,
    'Exceeds semester unit limit'
  );
});

test('identifies unresolvable prerequisite chains', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [['B']] },
    { code: 'B', units: 3, prerequisites: [['A']] }
  ];

  const plan = planGraduation(courses, []);

  assert.equal(plan.stopReason, 'blocked');

  for (const course of plan.remainingCourses) {
    assert.equal(
      course.reason,
      'Unresolvable prerequisite chain'
    );
  }
});

test('graduation planning does not modify completed input', () => {
  const completed = ['A'];

  planGraduation(graduationCourses, completed);

  assert.deepEqual(completed, ['A']);
});

test('does not schedule the same course twice', () => {
  const plan = planGraduation(graduationCourses, []);

  const codes = plan.semesters.flatMap(semester =>
    semester.courses.map(course => course.code)
  );

  assert.equal(new Set(codes).size, codes.length);
});

test('accepts an available alternative prerequisite', () => {
  const courses = [
    { code: 'A', units: 3, prerequisites: [] },
    { code: 'B', units: 3, prerequisites: [['A', 'X']] }
  ];

  const plan = planGraduation(courses, []);

  assert.equal(plan.allCoursesPlanned, true);
  assert.equal(plan.estimatedSemesters, 2);
});
