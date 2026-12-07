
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


function planGraduation(
  courses,
  completed,
  maxClasses = 4,
  maxUnits = 12,
  maxSemesters = 12
) {
  // Validate planning limits.
  if (!Number.isInteger(maxClasses) || maxClasses < 1 ||
      !Number.isFinite(maxUnits) || maxUnits <= 0 ||
      !Number.isInteger(maxSemesters) || maxSemesters < 1 ||
      maxSemesters > 20) {
    throw new Error('Invalid planning limits');
  }

  // Copy completed courses so we don't modify the original input.
  const simulatedCompleted = [...completed];
  const semesters = [];

  let totalUnits = 0;
  let totalCourses = 0;
  let stopReason = 'semester_limit';

  for (let semester = 1; semester <= maxSemesters; semester++) {

    // Stop if all courses have been completed.
    if (courses.every(course =>
      simulatedCompleted.includes(course.code)
    )) {
      stopReason = 'completed';
      break;
    }

    // Generate a plan using the existing recommendation algorithm.
    const plan = planSemester(
      courses,
      simulatedCompleted,
      maxClasses,
      maxUnits
    );

    // Stop if no additional courses can be taken.
    if (plan.courses.length === 0) {
      stopReason = 'blocked';
      break;
    }

    semesters.push({
      semester,
      courses: plan.courses,
      totalUnits: plan.totalUnits,
      totalClasses: plan.totalClasses
    });

    totalUnits += plan.totalUnits;
    totalCourses += plan.totalClasses;

    // Assume these courses are passed before the next semester.
    for (const course of plan.courses) {
      simulatedCompleted.push(course.code);
    }
  }

// Identify courses that could not be scheduled.
const knownCodes = new Set(courses.map(course => course.code));

const usableCourses = courses.filter(course =>
  Number.isFinite(Number(course.units)) &&
  Number(course.units) > 0 &&
  Number(course.units) <= maxUnits
);

// Determine which courses could eventually become available.
const reachable = findReachableCourses(
  usableCourses,
  simulatedCompleted
);

const remainingCourses = recommend(courses, simulatedCompleted)
  .map(course => {
    const units = Number(course.units);

    const externalPrerequisites = course.missing
      .flat()
      .filter(code => !knownCodes.has(code));

    let reason;

    if (!Number.isFinite(units) || units <= 0) {
      reason = 'Invalid course units';
    } else if (units > maxUnits) {
      reason = 'Exceeds semester unit limit';
    } else if (reachable.has(course.code)) {
      reason = 'Semester limit reached';
    } else if (course.missing.some(group =>
      group.every(code => !knownCodes.has(code))
    )) {
      reason = 'Prerequisites missing from course dataset';
    } else {
      reason = 'Unresolvable prerequisite chain';
    }

    return {
      ...course,
      reason,
      externalPrerequisites
    };
  });

  const allCoursesPlanned = remainingCourses.length === 0;
  
  if (allCoursesPlanned) {
    stopReason = 'completed';
  }

  return {
    semesters,
    estimatedSemesters: semesters.length,
    totalUnits,
    totalCourses,
    allCoursesPlanned,
    stopReason,
    remainingCourses
  };
}

module.exports = {
  eligible,
  recommend,
  countUnlockedCourses,
  countFutureCourses,
  planSemester,
  planGraduation
};

