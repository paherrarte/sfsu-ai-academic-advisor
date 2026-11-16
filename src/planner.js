
function eligible(course, completed) {
  // A student needs at least one course from each prerequisite group.
  return (course.prerequisites || []).every(group =>
    group.some(code => completed.includes(code))
  );
}

function recommend(courses, completed) {
  return courses
    .filter(course => !completed.includes(course.code))
    .map(course => ({
      ...course,
      eligible: eligible(course, completed),
      missing: (course.prerequisites || []).filter(group =>
        !group.some(code => completed.includes(code))
      )
    }));
}

function countUnlockedCourses(course, courses, completed) {
  // Check how many new courses become available after taking this one.
  const completedAfter = [...completed, course.code];

  return courses.filter(nextCourse => {
    // Don't count courses already completed or the course itself.
    if (completedAfter.includes(nextCourse.code)) {
      return false;
    }

    // Count only courses that weren't available before.
    return !eligible(nextCourse, completed) &&
      eligible(nextCourse, completedAfter);
  }).length;
}


function findReachableCourses(courses, completed) {
  const reachable = new Set(completed);
  let changed = true;

  // Keep finding courses that become available later.
  while (changed) {
    changed = false;

    for (const course of courses) {
      if (reachable.has(course.code)) {
        continue;
      }

      if (eligible(course, [...reachable])) {
        reachable.add(course.code);
        changed = true;
      }
    }
  }

  return reachable;
}

function countFutureCourses(course, courses, completed) {
  // Find future courses reachable without taking this course.
  const withoutCourse = findReachableCourses(
    courses.filter(item => item.code !== course.code),
    completed
  );

  // Find future courses reachable after taking this course.
  const withCourse = findReachableCourses(
    courses,
    [...completed, course.code]
  );

  let count = 0;

  for (const code of withCourse) {
    if (code !== course.code &&
        !completed.includes(code) &&
        !withoutCourse.has(code)) {
      count++;
    }
  }

  return count;
}

function planSemester(courses, completed, maxClasses = 4, maxUnits = 12) {
  if (!Number.isInteger(maxClasses) || maxClasses < 1 ||
      !Number.isFinite(maxUnits) || maxUnits <= 0) {
    throw new Error("Invalid semester limits");
  }

  // Find courses the student can currently take.
  const available = recommend(courses, completed)
    .filter(course => course.eligible);

  // Give each course a score based on how many future courses it unlocks.
  
const ranked = available.map(course => ({
  ...course,
  unlocks: countUnlockedCourses(course, courses, completed),
  futureCourses: countFutureCourses(course, courses, completed)
}));

// Prioritize longer prerequisite chains, then immediate unlocks.
ranked.sort((a, b) =>
  b.futureCourses - a.futureCourses || b.unlocks - a.unlocks
);


  const selected = [];
  let totalUnits = 0;

  for (const course of ranked) {
    if (selected.length >= maxClasses) {
      break;
    }

    const units = Number(course.units);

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

module.exports = {
  eligible,
  recommend,
  countUnlockedCourses,
  countFutureCourses,
  planSemester
};
