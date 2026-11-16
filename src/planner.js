
function eligible(course, completed) {
  // Each group needs at least one completed course.
  // Example: [["A", "B"], ["C"]] means (A or B) and C.
  return (course.prerequisites || []).every(group =>
    group.some(code => completed.includes(code))
  );
}

function recommend(courses, completed) {
  // Check every course the student hasn't completed yet.
  return courses
    .filter(course => !completed.includes(course.code))
    .map(course => ({
      ...course,
      eligible: eligible(course, completed),

      // Save any prerequisite groups the student hasn't met.
      missing: (course.prerequisites || []).filter(group =>
        !group.some(code => completed.includes(code))
      )
    }));
}

function planSemester(courses, completed, maxClasses = 4, maxUnits = 12) {
  // Make sure the limits are valid before planning.
  if (!Number.isInteger(maxClasses) || maxClasses < 1 ||
      !Number.isFinite(maxUnits) || maxUnits <= 0) {
    throw new Error("Invalid semester limits");
  }

  // Only consider courses the student can actually take.
  const available = recommend(courses, completed)
    .filter(course => course.eligible);

  const selected = [];
  let totalUnits = 0;

  // Pick courses without going over the student's limits.
  for (const course of available) {
    if (selected.length >= maxClasses) {
      break;
    }

    const units = Number(course.units);

    // Skip courses with missing or invalid unit values.
    if (!Number.isFinite(units) || units <= 0) {
      continue;
    }

    if (totalUnits + units <= maxUnits) {
      selected.push(course);
      totalUnits += units;
    }
  }

  return {
    courses: selected,
    totalUnits,
    totalClasses: selected.length
  };
}

module.exports = { eligible, recommend, planSemester };
