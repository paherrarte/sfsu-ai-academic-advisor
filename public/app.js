const coursesEl = document.querySelector('#courses');
const resultsEl = document.querySelector('#results');
const answerEl = document.querySelector('#answer');
const catalogStatus = document.querySelector('#catalog-status');
const selectionCount = document.querySelector('#selection-count');
const recommendationStatus = document.querySelector('#recommendation-status');
const searchInput = document.querySelector('#course-search');
let courses = [];

const completed = () => [...document.querySelectorAll('input[name="completed-course"]:checked')].map(input => input.value);
const addText = (parent, tag, value, className = '') => { const el = document.createElement(tag); el.textContent = value; el.className = className; parent.append(el); return el; };
const escapeGroups = groups => groups.map(group => group.join(' or ')).join(' and ');

function updateSelectionUI() { const selected = completed(); selectionCount.textContent = `${selected.length} selected`; catalogStatus.textContent = `${selected.length} of ${courses.length} courses selected`; }

function renderCourses(filter = '') {
  coursesEl.replaceChildren();
  const query = filter.trim().toLowerCase();
  const visible = courses.filter(course => `${course.code} ${course.title}`.toLowerCase().includes(query));
  if (!visible.length) { addText(coursesEl, 'p', 'No courses match your search.', 'empty-course'); return; }
  visible.forEach(course => { const label = document.createElement('label'); label.className = 'course-option'; const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.name = 'completed-course'; checkbox.value = course.code; checkbox.checked = completed().includes(course.code); checkbox.addEventListener('change', updateSelectionUI); const copy = document.createElement('span'); copy.className = 'course-copy'; addText(copy, 'strong', course.code); addText(copy, 'span', course.title); addText(label, 'span', `${course.units} units`, 'course-units'); label.prepend(checkbox, copy); coursesEl.append(label); });
}

function renderRecommendations(data) {
  resultsEl.replaceChildren();
  const eligible = data.filter(course => course.eligible); const locked = data.filter(course => !course.eligible);
  if (!data.length) { addText(resultsEl, 'p', 'No remaining courses found in the catalog.', 'empty-course'); return; }
  if (eligible.length) { const group = document.createElement('div'); group.className = 'result-group'; addText(group, 'div', `READY TO TAKE · ${eligible.length}`, 'result-label ready-label'); eligible.forEach(course => group.append(makeCourseCard(course, true))); resultsEl.append(group); }
  if (locked.length) { const group = document.createElement('div'); group.className = 'result-group locked-group'; addText(group, 'div', `LOCKED · ${locked.length}`, 'result-label locked-label'); locked.forEach(course => group.append(makeCourseCard(course, false))); resultsEl.append(group); }
  document.querySelector('#plan-controls').hidden = !eligible.length; recommendationStatus.textContent = `${eligible.length} ready`; recommendationStatus.className = eligible.length ? 'status-dot ready' : 'status-dot';
}

function makeCourseCard(course, isEligible) { const card = document.createElement('article'); card.className = `recommendation-card ${isEligible ? 'is-ready' : 'is-locked'}`; addText(card, 'div', isEligible ? '✓' : '▣', 'course-status-icon'); const body = document.createElement('div'); body.className = 'recommendation-copy'; addText(body, 'strong', course.code); addText(body, 'span', course.title.replace(' (DEMO ONLY)', '')); addText(body, 'small', isEligible ? `${course.units} units · Prerequisites met` : `Needs: ${escapeGroups(course.missing)}`); card.append(body); return card; }
async function postJSON(url, body) { const response = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)}); const data = await response.json(); if (!response.ok) throw new Error(data.error || 'Request failed'); return data; }

fetch('/api/courses').then(response => { if (!response.ok) throw new Error(); return response.json(); }).then(data => { courses = data; renderCourses(); updateSelectionUI(); catalogStatus.textContent = `${courses.length} demo courses available`; }).catch(() => { coursesEl.replaceChildren(); addText(coursesEl, 'p', 'Could not load the course catalog. Is the server running?', 'error-message'); catalogStatus.textContent = 'Catalog unavailable'; });
searchInput.addEventListener('input', event => renderCourses(event.target.value));
document.querySelector('#select-all').addEventListener('click', () => { document.querySelectorAll('input[name="completed-course"]').forEach(input => { input.checked = true; }); updateSelectionUI(); });
document.querySelector('#clear-all').addEventListener('click', () => { document.querySelectorAll('input[name="completed-course"]').forEach(input => { input.checked = false; }); updateSelectionUI(); resultsEl.innerHTML = '<div class="empty-state"><div class="empty-icon">✦</div><strong>Your recommendations will appear here</strong><p>Select completed courses, then check your eligibility.</p></div>'; document.querySelector('#plan-controls').hidden = true; document.querySelector('#plan-results').hidden = true; recommendationStatus.textContent = 'Waiting'; });

document.querySelector('#recommend').addEventListener('click', async () => { const button = document.querySelector('#recommend'); button.disabled = true; button.innerHTML = '<span class="spinner"></span> Checking...'; resultsEl.innerHTML = '<div class="loading-state">Reviewing prerequisites<span class="dots">...</span></div>'; try { const data = await postJSON('/api/recommend', {completed: completed()}); renderRecommendations(data); } catch { resultsEl.innerHTML = '<p class="error-message">Unable to calculate recommendations. Please try again.</p>'; recommendationStatus.textContent = 'Error'; } finally { button.disabled = false; button.innerHTML = '<span>✦</span> Check eligibility'; } });

document.querySelector('#build-plan').addEventListener('click', async () => { const planResults = document.querySelector('#plan-results'); planResults.hidden = false; planResults.innerHTML = '<div class="loading-state">Building your plan<span class="dots">...</span></div>'; try { const data = await postJSON('/api/plan', {completed: completed(), maxClasses: Number(document.querySelector('#max-classes').value), maxUnits: Number(document.querySelector('#max-units').value)}); planResults.replaceChildren(); const heading = document.createElement('div'); heading.className = 'plan-heading'; addText(heading, 'strong', 'Suggested semester plan'); addText(heading, 'span', `${data.totalClasses} classes · ${data.totalUnits} units`); planResults.append(heading); data.courses.forEach(course => planResults.append(makeCourseCard(course, true))); if (!data.courses.length) addText(planResults, 'p', 'No courses fit the selected limits.', 'empty-course'); } catch (error) { planResults.textContent = error.message; } });

document.querySelector('#ask').addEventListener('submit', async event => { event.preventDefault(); const button = event.currentTarget.querySelector('button'); button.disabled = true; button.innerHTML = '<span class="spinner"></span> Thinking...'; answerEl.hidden = false; answerEl.className = 'answer loading-state'; answerEl.textContent = 'Reviewing the available course records...'; try { const data = await postJSON('/api/explain', {completed: completed(), question: document.querySelector('#question').value.trim()}); answerEl.className = 'answer'; answerEl.textContent = data.answer || data.error || 'No response returned.'; } catch (error) { answerEl.className = 'answer error-message'; answerEl.textContent = error.message; } finally { button.disabled = false; button.innerHTML = 'Ask advisor <span>→</span>'; } });
