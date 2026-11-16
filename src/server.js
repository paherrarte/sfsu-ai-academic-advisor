require('dotenv').config();
const express = require('express');
const path = require('path');
const OpenAI = require('openai');
const courses = require('../data/courses.json');
const {recommend} = require('./planner');
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));
app.get('/api/courses', (_req, res) => res.json(courses));
app.post('/api/recommend', (req, res) => {
  const completed = req.body.completed;
  if (!Array.isArray(completed) || !completed.every(x => typeof x === 'string')) return res.status(400).json({error:'completed must be an array of course codes'});
  res.json(recommend(courses, completed));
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
app.listen(process.env.PORT || 3000, () => console.log(`Advisor running at http://localhost:${process.env.PORT || 3000}`));
