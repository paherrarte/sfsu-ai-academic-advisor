# SFSU AI Academic Advisor — CSC 603 Fall 2026

Three-person student project. **This is a starter prototype, not a completed or verified SFSU advising system.** Course records in `data/courses.json` are intentionally fictional DEMO records and MUST be replaced with verified SFSU CS catalog data before presenting as an SFSU planner.

## Setup
1. Install Node.js (version 20 or later recommended).
2. Run `npm install`.
3. Copy `.env.example` to `.env` and optionally enter your own `OPENAI_API_KEY`. Never commit `.env`.
4. Run `npm start` and open http://localhost:3000.
5. Run `npm test` to check the prerequisite logic.

Without an API key, the course recommendation demo still works. The AI endpoint displays a configuration message.

## Team responsibilities
- Leader/backend: Express routes, prerequisite logic, GitHub integration, final demo coordination.
- Frontend: course selection UI, recommendations display, usability.
- Data/AI: replace demo records with verified catalog-year data, document sources, test OpenAI integration.

## Important scope limits
- No live class schedule or seat availability.
- No automatic transcript import or official graduation clearance.
- Only supports explicitly encoded prerequisites, not all academic policies.
- All recommendations must be treated as unofficial planning assistance.

## Next steps
1. Replace DEMO courses with verified SFSU CS courses and source URLs.
2. Add at least 15 test scenarios with expected eligibility.
3. Improve course recommendation ordering and UI.
4. Add a real SQLite database if time allows; the initial starter uses JSON to reduce setup friction.
5. Record screenshots and GitHub commits as contribution evidence.
