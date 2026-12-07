# Course Data Sources

## Catalog Year

2026–2027 San Francisco State University Academic Bulletin.

## Official Sources

- Computer Science Course Catalog: https://bulletin.sfsu.edu/courses/csc/
- Mathematics Course Catalog: https://bulletin.sfsu.edu/courses/math/
- Physics Course Catalog: https://bulletin.sfsu.edu/courses/phys/
- Engineering Course Catalog: https://bulletin.sfsu.edu/courses/engr/
- Computer Science B.S. Degree Requirements: https://bulletin.sfsu.edu/colleges/science-engineering/computer-science/bs-computer-science/

## Dataset Overview

The course database contains 41 course records intended to support undergraduate Computer Science academic planning.

| Category | Number of Courses |
|---|---:|
| Core Computer Science | 9 |
| Advanced Computer Science | 3 |
| Mathematics and Physics | 8 |
| Senior Elective Options | 12 |
| Supporting Courses | 9 |
| Total | 41 |

These categories represent the current prototype dataset. Elective and supporting courses are not necessarily required for every student.

## Data Structure

Each course record contains:

- `code`: Course identifier
- `title`: Course title
- `units`: Academic units
- `prerequisites`: Course-based prerequisite groups
- `source`: Official catalog URL
- `catalogYear`: Applicable academic catalog year
- `category`: Course classification
- `prerequisiteNotes`: Additional enrollment requirements and limitations

## Prerequisite Logic

Prerequisites are represented using arrays of OR groups.

- An empty array represents no encoded course-completion prerequisites.
- `[["A"]]` represents a requirement to complete course A.
- `[["A", "B"]]` represents A OR B.
- `[["A"], ["B"]]` represents A AND B.
- `[["A", "B"], ["C"]]` represents (A OR B) AND C.

## External Prerequisites

CSC 210 is retained as an accepted alternative prerequisite because it is referenced in the current Computer Science catalog.

A standalone record is not included because its current course information could not be verified. The current application does not yet allow students to select this external prerequisite.

## Known Limitations

The current prerequisite algorithm evaluates course completion but does not independently verify:

- Minimum course grades
- GPA requirements
- Instructor permission
- Major or minor restrictions
- Class standing
- Mathematics placement
- Equivalent or transfer coursework
- Concurrent enrollment
- Live course availability
- General education requirements
- Official graduation eligibility

Additional enrollment conditions are documented in the prerequisiteNotes field where applicable.

The current graduation planning algorithm also requires further integration to distinguish required courses from elective and supporting courses.

## Verification Status

The dataset is based on official SFSU catalog information. A final record-by-record accuracy review is pending.

## Academic Advising Disclaimer

This application is an unofficial academic planning prototype. Recommendations are based on the encoded course data and should not be interpreted as official enrollment approval or graduation clearance.

Students should consult the official SFSU Academic Bulletin and an academic advisor before making academic decisions.