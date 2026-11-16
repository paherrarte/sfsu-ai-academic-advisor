// Prerequisites are arrays of alternatives: [["A", "B"], ["C"]] means (A OR B) AND C.
function eligible(course, completed) {
  return (course.prerequisites || []).every(group => group.some(code => completed.includes(code)));
}
function recommend(courses, completed) {
  return courses.filter(course => !completed.includes(course.code)).map(course => ({
    ...course,
    eligible: eligible(course, completed),
    missing: (course.prerequisites || []).filter(group => !group.some(code => completed.includes(code)))
  }));
}
module.exports = {eligible, recommend};
