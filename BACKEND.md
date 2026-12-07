# Backend Implementation

## Overview

The backend of the SFSU AI Academic Advisor was developed using Node.js and Express. It handles prerequisite validation, course recommendations, course prioritization, and semester planning based on a student's completed courses and academic preferences.

## Main Features

- Checks course eligibility based on completed prerequisites.
- Supports AND and OR prerequisite relationships.
- Identifies missing prerequisites.
- Excludes previously completed courses from recommendations.
- Prioritizes courses based on their impact on future course availability.
- Generates single-semester and multi-semester academic plans.
- Respects maximum class and unit limits.
- Identifies courses that cannot be scheduled and explains why.
- Validates API inputs and rejects invalid requests.

## Course Prioritization Algorithm

Instead of recommending courses only based on current eligibility, the planner evaluates how completing a course affects future course availability.

Each eligible course receives two scores:

- **Immediate unlocks:** The number of courses that become available immediately after completing the course.
- **Future courses:** The number of additional courses that become reachable through multiple levels of prerequisite relationships and depend on taking the course.

Courses are ranked primarily by future course impact and secondarily by immediate unlocks. This helps prioritize important prerequisite courses that could otherwise delay academic progress.

## Multi-Semester Planning

The planner generates academic plans by simulating one semester at a time. After each semester, scheduled courses are treated as completed before generating the following semester.

The process stops when:

- All courses in the dataset have been scheduled.
- The maximum number of semesters has been reached.
- No additional courses can be scheduled.

The planner also provides explanations for remaining courses, including missing prerequisites, unit restrictions, and unresolvable prerequisite chains.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/courses | Retrieve the course dataset |
| POST | /api/recommend | Check course eligibility and missing prerequisites |
| POST | /api/plan | Generate a single-semester plan |
| POST | /api/graduation-plan | Generate a multi-semester plan |

The application also provides an AI explanation endpoint at `/api/explain`, handled separately from the deterministic planning algorithm.

## Testing

Automated testing was implemented using the built-in Node.js testing framework.

The project currently contains:

- 28 planner tests.
- 11 backend API tests.
- 20 course dataset validation tests.

All 59 automated tests passed.

An additional integration test using the 41-course SFSU dataset successfully scheduled all 41 courses across 11 simulated semesters with a maximum of four classes and 12 units per semester.

Independent test data is used for API testing so that future changes to the actual SFSU dataset do not invalidate controlled test scenarios.

## Limitations

The planner is an academic planning aid and does not replace official academic advising.

The current implementation does not fully account for:

- Semester-specific course availability.
- Minimum grade requirements.
- Concurrent enrollment requirements.
- Elective selection requirements.
- General education and official graduation requirements.

The algorithm prioritizes courses using prerequisite relationships but does not guarantee the shortest possible graduation plan. Students should verify recommendations with an official academic advisor.