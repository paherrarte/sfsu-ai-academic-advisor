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
