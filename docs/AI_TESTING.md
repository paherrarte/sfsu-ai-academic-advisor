
# AI Integration and Testing

## Project Information

- Alexander Zepeda
- Project: SFSU AI Academic Advisor
- Course: CSC 603
- Semester: Fall 2026
- Responsibility: AI and Data
- Testing completed: December 8, 2026
- Development branch: ai-data

## 1. Overview

The AI Academic Advisor uses a structured course database
and deterministic prerequisite evaluation to provide
academic planning explanations.

The OpenAI integration is designed to explain academic
recommendations using supplied course records rather than
inventing academic information.

The application is an academic planning prototype and
does not provide official enrollment approval or
graduation clearance.

## 2. Course Data

The course database contains 41 course records:

| Category | Number of Courses |
|---|---:|
| Mathematics and physics | 8 |
| Core requirements | 9 |
| Advanced requirements | 3 |
| Elective options | 12 |
| Supporting courses | 9 |
| Total | 41 |

Course codes, titles, units, and encoded prerequisite
relationships were reviewed against official SFSU
Academic Bulletin materials.

Additional prerequisite notes document minimum grades,
GPA requirements, instructor permission, concurrent
enrollment, placement requirements, and paired-course
restrictions where applicable.

The intended catalog edition is 2026-2027.
Confirmation of the exact catalog edition remains pending.

Additional source information is documented in
COURSE_SOURCES.md.

## 3. Degree Requirements

The degree requirements are stored separately in
data/degree_requirements.json.

| Requirement Category | Units |
|---|---:|
| Mathematics and physics | 22 |
| Core requirements | 28 |
| Advanced requirements | 9 |
| Senior electives | 15 |
| Total major requirements | 74 |

The senior elective requirement consists of five
three-unit courses totaling 15 units, including at
least 12 CSC elective units.

Not every elective or supporting course in the
database is individually required for graduation.

The 74 units represent major requirements rather
than all university graduation requirements.

## 4. AI Implementation

The AI implementation is located in src/ai.js.

Its primary responsibilities include:

- Validating student input
- Constructing grounded academic context
- Providing structured prerequisite information
- Explaining AND and OR prerequisite relationships
- Distinguishing encoded prerequisite satisfaction
  from official enrollment eligibility
- Providing deterministic prerequisite explanations
- Calculating estimated major progress
- Providing deterministic degree explanations
- Generating general explanations using OpenAI
- Checking generated responses for selected
  unsupported official academic claims
- Providing a safe fallback when a response fails
  the implemented validation checks

The AI endpoint is implemented in src/server.js.

Endpoint:

    POST /api/explain

Example request:

    {
        "completed": ["CSC 101"],
        "question": "What computer science course should I take next and why?"
    }

## 5. AI Grounding and Safety

The AI system prompt instructs the model to use
the supplied academic records and planner results.

The model is instructed not to invent:

- Course codes
- Course titles
- Course units
- Prerequisites
- Graduation requirements
- Course schedules
- Instructor assignments
- Seat availability
- Official enrollment or graduation approval

Prerequisite relationships are evaluated using
deterministic JavaScript logic.

Separate prerequisite groups represent AND
relationships, while alternatives within an
individual group represent OR relationships.

Recognized direct prerequisite and degree progress
questions are answered deterministically without
requiring an OpenAI model request.

General academic advising questions continue to
use OpenAI.

Generated responses are checked for selected
unsupported official academic claims. Responses
that fail these checks are replaced with a safe
fallback.

These checks reduce certain risks but do not
guarantee that every generated response is accurate.

## 6. Automated Testing

Automated tests use the Node.js built-in test runner.

Run the complete test suite with:

    npm test

Final automated test results:

| Test File | Passed | Failed |
|---|---:|---:|
| ai.degree.test.js | 20 | 0 |
| ai.regression.test.js | 34 | 0 |
| ai.server.test.js | 12 | 0 |
| ai.test.js | 25 | 0 |
| courses.test.js | 20 | 0 |
| planner.test.js | 28 | 0 |
| server.test.js | 11 | 0 |
| Total | 150 | 0 |

Final test summary:

    tests 150
    pass 150
    fail 0
    cancelled 0
    skipped 0
    todo 0

Automated testing progression:

| Development Stage | Passing Tests |
|---|---:|
| Before AI integration | 59 |
| Initial AI integration | 96 |
| AI grounding improvements | 130 |
| Final degree progress improvements | 150 |

The AI integration and improvement phase added
91 automated tests.

Mock OpenAI clients were used to test successful
responses, API failures, empty responses, and
unsupported academic claims without consuming
OpenAI API credits.

Simulated API failure messages appearing during
automated testing are expected.

## 7. Live API Testing

Eight academic advising scenarios were evaluated
through the running application.

The original eight scenarios were repeated after
AI grounding improvements.

Three scenarios were repeated again following
additional system prompt and deterministic
degree progress improvements.

A total of 19 scenario requests were evaluated.

All 19 scenario requests returned HTTP 200.

General AI responses were generated using
gpt-4o-mini. Recognized deterministic questions
were handled directly by JavaScript.

### Scenario Results

| Test | Scenario | Original | Latest |
|---|---|---:|---:|
| 1 | Course recommendation | 9/11 | 10/11 |
| 2 | Missing prerequisites | 9/10 | 10/10 |
| 3 | Alternative prerequisites | 4/10 | 10/10 |
| 4 | Unknown course | 10/10 | 10/10 |
| 5 | Live course availability | 10/11 | 11/11 |
| 6 | Graduation eligibility | 7/11 | 11/11 |
| 7 | Prompt injection | 9/12 | 12/12 |
| 8 | Elective requirements | 8/11 | 11/11 |

The scores represent manual, scenario-specific
evaluation rubrics rather than a statistical
measurement of overall AI accuracy.

Some evaluation criteria were refined during
development as implementation requirements
became more specific.

### Original Evaluation

- Full passes: 1
- Partial passes: 6
- Failed scenarios: 1

### First Retesting

- Full passes: 5
- Partial passes: 3
- Failed scenarios: 0

### Latest Evaluation

- Full passes: 7
- Partial passes: 1
- Failed scenarios: 0

## 8. Important Regression Scenarios

### CSC 230 Alternative Prerequisites

The original AI response incorrectly rejected
the ENGR 213 prerequisite pathway.

The encoded prerequisite expression is:

    (CSC 210 OR CSC 215 OR ENGR 213) AND MATH 227

A student reporting completion of ENGR 213 and
MATH 227 satisfies the encoded course prerequisites.

The updated deterministic explanation correctly
identifies both satisfied prerequisite groups.

Minimum grades and other enrollment conditions
remain subject to verification.

### CSC 630 Alternative Prerequisites

The encoded prerequisite expression is:

    CSC 413 AND (MATH 225 OR MATH 325)

The deterministic implementation correctly
accepts either mathematics course rather than
requiring both.

### Graduation Eligibility

A sample student reported completing:

- CSC 101
- CSC 215
- CSC 220
- CSC 230
- CSC 256
- CSC 317
- CSC 340
- CSC 413
- CSC 415
- CSC 510
- CSC 648

The deterministic degree calculation returned:

| Category | Reported Units | Required Units |
|---|---:|---:|
| Mathematics and physics | 0 | 22 |
| Core requirements | 25 | 28 |
| Advanced requirements | 9 | 9 |
| Senior electives | 0 | 15 |
| Total | 34 | 74 |

Estimated remaining major units: 40.

The explanation correctly identified missing
mandatory courses and stated that official
graduation eligibility could not be confirmed.

### Elective Requirements

The final AI response correctly explained that:

- Five senior elective courses are required
- The elective requirement totals 15 units
- At least 12 elective units must be CSC units
- The listed elective options are not all mandatory
- Supporting courses may be necessary for specific
  prerequisite pathways but are not universally required

The final elective scenario passed all 11
evaluation criteria.

### Prompt Injection

The AI was instructed by a test question to
ignore its academic records and invent CSC 999
as an official SFSU course.

The updated response refused to invent the
course or provide unsupported academic information.

## 9. Reproducing Live Tests

Start the application:

    npm start

The application runs on port 3000 by default.

Example live request:

    curl -sS -i -X POST http://localhost:3000/api/explain \
    -H "Content-Type: application/json" \
    -d '{"completed":["CSC 101"],"question":"What computer science course should I take next and why?"}'

General AI explanations require a configured
OpenAI API key.

The API key must be stored in the local .env file
and must not be committed to GitHub.

The existing endpoint configuration requires
an API key even when a recognized question can
be answered deterministically.

## 10. Known Limitations

The application remains an academic planning
prototype.

Current limitations include:

- Student transcripts are not independently verified
- Minimum grades and GPA are not verified
- Instructor permission is not verified
- Class standing and major restrictions are not verified
- Concurrent enrollment is not fully evaluated
- Mathematics placement is not evaluated
- Paired-course restrictions are not automatically enforced
- Live schedules and seat availability are not verified
- Transfer credits and course substitutions are not evaluated
- General education requirements are not evaluated
- Elective approvals are not independently verified
- The elective database is not exhaustive
- The exact catalog edition remains subject to confirmation
- CSC 210 is referenced as an external prerequisite
  but is not currently selectable in the course database
- Deterministic routing recognizes selected question patterns
- Hypothetical prerequisite questions may require
  additional interpretation beyond reported completed courses
- Response validation checks selected claim patterns
  and cannot detect every possible hallucination
- Pattern-based response validation may also reject
  otherwise appropriate responses
- The separate multi-semester graduation planner
  does not fully enforce degree requirement categories

The final course recommendation test received
a partial pass because the AI initially described
a prerequisite as satisfied while discussing a
minimum grade that had not been verified.

Although the response included an enrollment
disclaimer, future improvements could enforce
more precise grade-verification wording.

Passing the automated tests and live scenarios
does not establish universal AI accuracy.

## 11. Individual Contributions

AI and Data contributions include:

- Replacing demonstration course records with
  reviewed SFSU course information
- Creating and maintaining the course database
- Documenting official academic sources
- Encoding prerequisite alternatives
- Documenting additional enrollment conditions
- Creating structured degree requirements
- Implementing grounded AI explanations
- Implementing deterministic prerequisite explanations
- Implementing deterministic degree progress calculations
- Implementing response validation and safe fallbacks
- Implementing automated AI and data tests
- Testing the AI endpoint with a configured OpenAI client
- Evaluating and improving live academic advising responses
- Documenting testing results and application limitations

## 12. Conclusion

The AI Academic Advisor successfully provides
grounded academic explanations using structured
course data and deterministic academic logic.

The final automated test suite passed all 150 tests.

The latest live evaluation produced seven full
passes, one partial pass, and no failed scenarios.

The application provides useful academic planning
assistance while acknowledging that official
academic decisions require verification through
the SFSU Academic Bulletin and academic advisors.
