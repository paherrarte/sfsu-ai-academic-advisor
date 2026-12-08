# Course Data Sources

## Catalog Year

2026–2027 San Francisco State University Academic Bulletin is the target catalog edition for this prototype.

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

The database contains selected elective options and supporting courses. Not every course in the database is required for graduation.

## Degree Requirements

The `data/degree_requirements.json` file contains structured Computer Science major requirements based on the reviewed Academic Bulletin.

| Category | Required Units |
|---|---:|
| Mathematics and Physics | 22 |
| Core Computer Science | 28 |
| Advanced Computer Science | 9 |
| Senior Electives | 15 |
| Total Major Units | 74 |

The major requires 59 non-elective units and 15 senior elective units.

Students must complete five three-unit senior electives, including at least 12 units from qualifying Computer Science courses.

CSC 601, CSC 602, CSC 648, and CSC 694 are excluded from the standard 600-level elective options.

Graduate electives and exceptions are subject to additional catalog restrictions and academic advisor approval where applicable.

The 74 units represent major requirements rather than all university graduation requirements.

## Data Structure

Each course record in `data/courses.json` contains:

- `code`: Course identifier
- `title`: Course title
- `units`: Academic units
- `prerequisites`: Course-based prerequisite groups
- `source`: Official catalog URL
- `catalogYear`: Target academic catalog year
- `category`: Course classification
- `prerequisiteNotes`: Additional enrollment requirements and limitations

The `data/degree_requirements.json` file contains:

- University and degree information
- Required major units
- Required course categories
- Required course identifiers
- Senior elective requirements
- Minimum required course grades
- Supporting course information
- Academic planning limitations
- Official source URL

## Prerequisite Logic

Prerequisites are represented using arrays of OR groups.

- An empty array represents no encoded course-completion prerequisites.
- `[["A"]]` represents a requirement to complete course A.
- `[["A", "B"]]` represents A OR B.
- `[["A"], ["B"]]` represents A AND B.
- `[["A", "B"], ["C"]]` represents (A OR B) AND C.

All prerequisite groups must be satisfied, but only one course within each group is required.

Satisfying encoded course prerequisites does not guarantee official enrollment eligibility.

## External Prerequisites

CSC 210 is retained as an accepted alternative prerequisite because it is referenced in the Computer Science catalog.

A standalone record is not included because its current course information could not be verified. The current application does not yet allow students to select this external prerequisite.

## Additional Enrollment Conditions

Additional enrollment conditions are documented in the `prerequisiteNotes` field where applicable.

These include minimum grades, GPA requirements, instructor permission, class standing, concurrent enrollment, mathematics placement, alternative prerequisite pathways, and paired undergraduate and graduate course restrictions.

These conditions are documented for informational purposes and are not automatically enforced by the current prerequisite algorithm.

## Known Limitations

The current prerequisite algorithm evaluates reported course completion but does not independently verify:

- Minimum course grades
- GPA requirements
- Instructor permission
- Major or minor restrictions
- Class standing
- Mathematics placement
- Equivalent or transfer coursework
- Concurrent enrollment
- Paired-course repeat restrictions
- Live course availability
- General education requirements
- Official student transcripts
- Official graduation eligibility

The current graduation planning algorithm requires further integration to distinguish required courses from elective and supporting courses.

The degree requirements data file provides structured academic information but does not independently perform an official degree audit.

The elective dataset is not exhaustive, and detailed graduate elective exceptions are not automatically evaluated.

## Verification Status

The 41 course records were reviewed against copies of the official SFSU departmental course catalogs.

Course identifiers, titles, units, and encoded prerequisite relationships were compared with the supplied catalog descriptions.

Additional prerequisite notes were updated to document paired-course restrictions and mathematics placement and prerequisite alternatives.

The degree requirements data was reviewed against the supplied Computer Science B.S. degree requirements document.

Internal validation confirmed that the required course identifiers exist in the database and that their unit totals are consistent with the 74-unit major requirement.

Following the prerequisite note updates, all 20 course-specific automated tests and all 96 project-wide automated tests passed.

Automated tests establish internal consistency and expected software behavior rather than independent catalog accuracy.

The exact academic catalog edition remains subject to confirmation. Students should consult the applicable official catalog for their academic requirements.

## Academic Advising Disclaimer

This application is an unofficial academic planning prototype.

Recommendations are based on encoded course information and reported completed courses. They should not be interpreted as official enrollment approval or graduation clearance.

Students should consult the official SFSU Academic Bulletin and an academic advisor before making academic decisions.