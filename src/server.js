require('dotenv').config();
const express = require('express');
const path = require('path');
const OpenAI = require('openai');
const defaultCourses = require('../data/courses.json');
const { recommend, planSemester, planGraduation } = require('./planner');

function createApp(courses = defaultCourses) {
  const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));
app.get('/api/courses', (_req, res) => res.json(courses));
app.post('/api/recommend', (req, res) => {
  const completed = req.body.completed;
  if (!Array.isArray(completed) || !completed.every(x => typeof x === 'string')) return res.status(400).json({error:'completed must be an array of course codes'});
  res.json(recommend(courses, completed));
});


app.post('/api/plan', (req, res) => {
  const { completed, maxClasses, maxUnits } = req.body || {};

  // Make sure completed courses are sent as an array of strings.
  if (!Array.isArray(completed) ||
      !completed.every(code =>
        typeof code === 'string' && code.trim() !== ''
      )) {
    return res.status(400).json({
      error: 'Completed courses must be a list of valid course codes.'
    });
  }

  // Check that each course exists in our database.
  const knownCourses = new Set(courses.map(course => course.code));
  const unknownCourses = completed.filter(code => !knownCourses.has(code));

  if (unknownCourses.length > 0) {
    return res.status(400).json({
      error: 'Some completed courses were not found.',
      unknownCourses
    });
  }

  // Prevent students from submitting the same course twice.
  if (new Set(completed).size !== completed.length) {
    return res.status(400).json({
      error: 'Completed courses cannot contain duplicates.'
    });
  }

  // Use default limits if none were provided.
  const classLimit = maxClasses === undefined ? 4 : maxClasses;
  const unitLimit = maxUnits === undefined ? 12 : maxUnits;

  // Reject invalid semester limits.
  if (!Number.isInteger(classLimit) || classLimit < 1 ||
      !Number.isFinite(unitLimit) || unitLimit <= 0) {
    return res.status(400).json({
      error: 'Please enter valid class and unit limits.'
    });
  }

  // Generate the semester plan only after validation passes.
  const plan = planSemester(courses, completed, classLimit, unitLimit);

  res.json(plan);
});


app.post('/api/graduation-plan', (req, res) => {
  const {
    completed,
    maxClasses = 4,
    maxUnits = 12,
    maxSemesters = 12
  } = req.body || {};

  // Validate completed course codes.
  if (!Array.isArray(completed) ||
      !completed.every(code =>
        typeof code === 'string' && code.trim() !== ''
      )) {
    return res.status(400).json({
      error: 'Completed courses must be a list of valid course codes.'
    });
  }

  // Reject unknown courses.
  const knownCourses = new Set(courses.map(course => course.code));
  const unknownCourses = completed.filter(
    code => !knownCourses.has(code)
  );

  if (unknownCourses.length > 0) {
    return res.status(400).json({
      error: 'Some completed courses were not found.',
      unknownCourses
    });
  }

  // Reject duplicate completed courses.
  if (new Set(completed).size !== completed.length) {
    return res.status(400).json({
      error: 'Completed courses cannot contain duplicates.'
    });
  }

  // Validate planning preferences.
  if (!Number.isInteger(maxClasses) || maxClasses < 1 ||
      !Number.isFinite(maxUnits) || maxUnits <= 0 ||
      !Number.isInteger(maxSemesters) ||
      maxSemesters < 1 || maxSemesters > 20) {
    return res.status(400).json({
      error: 'Please enter valid planning limits.'
    });
  }

  const plan = planGraduation(
    courses,
    completed,
    maxClasses,
    maxUnits,
    maxSemesters
  );

  res.json(plan);
});

app.post('/api/explain', async (req, res) => {
  const {completed, question} = req.body;
  if (!Array.isArray(completed) || !completed.every(x => typeof x === 'string') || typeof question !== 'string' || !question.trim() || question.length > 1000) return res.status(400).json({error:'Provide completed course codes and a question under 1000 characters'});
  if (!process.env.OPENAI_API_KEY) return res.status(503).json({error:'AI not configured yet. Add OPENAI_API_KEY to .env.'});
  try {
    const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY});
    const results = recommend(courses, completed);
    const response = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        {role:'system', content:'You are a course-planning explainer, NOT an official academic advisor. Only use the supplied course records and eligibility results. Do not invent prerequisites, offerings, graduation status, or course requirements. Say when information is missing. Course records labeled placeholder are DEMO ONLY.'},
        {role:'user', content:JSON.stringify({completed, courses:results, studentQuestion:question})}
      ]
    });
    res.json({answer:response.choices[0]?.message?.content || 'No response returned.'});
  } catch (err) { console.error(err.message); res.status(502).json({error:'AI request failed. Check server logs.'}); }
});


  return app;
}

const app = createApp();

if (require.main === module) {
  const port = process.env.PORT || 3000;

  app.listen(port, () => {
    console.log(`Advisor running at http://localhost:${port}`);
  });
}

// Export the app and allow tests to supply their own course data.
module.exports = app;
module.exports.createApp = createApp;
