
const coursesEl = document.querySelector('#courses');
const resultsEl = document.querySelector('#results');
const answerEl = document.querySelector('#answer');
const catalogStatus = document.querySelector('#catalog-status');
const selectionCount = document.querySelector('#selection-count');
const recommendationStatus = document.querySelector('#recommendation-status');
const searchInput = document.querySelector('#course-search');

let courses = [];

// Preserve completed course selections across search results
const selectedCourses = new Set();

// Track selection changes to prevent outdated API responses
let selectionVersion = 0;

// Return all selected courses, including courses hidden by search
const completed = () => [...selectedCourses];

const addText = (parent, tag, value, className = '') => {
  const el = document.createElement(tag);
  el.textContent = value;
  el.className = className;
  parent.append(el);
  return el;
};

const escapeGroups = groups =>
  groups.map(group => group.join(' or ')).join(' and ');

// Update the selection counter using stored selections
function updateSelectionUI() {
  const selected = completed();

  selectionCount.textContent = `${selected.length} selected`;
  catalogStatus.textContent =
    `${selected.length} of ${courses.length} courses selected`;
}

// Clear results that no longer match the completed course selection
function invalidateResults() {
  selectionVersion++;

  resultsEl.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">✦</div>
      <strong>Your recommendations will appear here</strong>
      <p>Select completed courses, then check your eligibility.</p>
    </div>
  `;

  document.querySelector('#plan-controls').hidden = true;

  const planResults = document.querySelector('#plan-results');
  planResults.hidden = true;
  planResults.replaceChildren();

  answerEl.hidden = true;
  answerEl.replaceChildren();
  answerEl.className = 'answer';

  recommendationStatus.textContent = 'Waiting';
  recommendationStatus.className = 'status-dot';
}

// Update the interface after completed course selections change
function handleSelectionChange() {
  updateSelectionUI();
  invalidateResults();
}

// Render courses without losing previously selected courses
function renderCourses(filter = '') {
  coursesEl.replaceChildren();

  const query = filter.trim().toLowerCase();

  const visible = courses.filter(course =>
    `${course.code} ${course.title}`.toLowerCase().includes(query)
  );

  if (!visible.length) {
    addText(
      coursesEl,
      'p',
      'No courses match your search.',
      'empty-course'
    );

    updateSelectionUI();
    return;
  }

  visible.forEach(course => {
    const label = document.createElement('label');
    label.className = 'course-option';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.name = 'completed-course';
    checkbox.value = course.code;

    // Restore the checkbox from persistent selection state
    checkbox.checked = selectedCourses.has(course.code);

    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        selectedCourses.add(course.code);
      } else {
        selectedCourses.delete(course.code);
      }

      handleSelectionChange();
    });

    const copy = document.createElement('span');
    copy.className = 'course-copy';

    addText(copy, 'strong', course.code);
    addText(copy, 'span', course.title);

    addText(
      label,
      'span',
      `${course.units} units`,
      'course-units'
    );

    label.prepend(checkbox, copy);
    coursesEl.append(label);
  });

  updateSelectionUI();
}

function renderRecommendations(data) {
  resultsEl.replaceChildren();

  const eligible = data.filter(course => course.eligible);
  const locked = data.filter(course => !course.eligible);

  document.querySelector('#plan-controls').hidden =
    !eligible.length;

  recommendationStatus.textContent = `${eligible.length} ready`;

  recommendationStatus.className = eligible.length
    ? 'status-dot ready'
    : 'status-dot';

  if (!data.length) {
    addText(
      resultsEl,
      'p',
      'No remaining courses found in the catalog.',
      'empty-course'
    );

    return;
  }

  if (eligible.length) {
    const group = document.createElement('div');
    group.className = 'result-group';

    addText(
      group,
      'div',
      `READY TO TAKE · ${eligible.length}`,
      'result-label ready-label'
    );

    eligible.forEach(course =>
      group.append(makeCourseCard(course, true))
    );

    resultsEl.append(group);
  }

  if (locked.length) {
    const group = document.createElement('div');
    group.className = 'result-group locked-group';

    addText(
      group,
      'div',
      `LOCKED · ${locked.length}`,
      'result-label locked-label'
    );

    locked.forEach(course =>
      group.append(makeCourseCard(course, false))
    );

    resultsEl.append(group);
  }
}

function makeCourseCard(course, isEligible) {
  const card = document.createElement('article');

  card.className =
    `recommendation-card ${isEligible ? 'is-ready' : 'is-locked'}`;

  addText(
    card,
    'div',
    isEligible ? '✓' : '▣',
    'course-status-icon'
  );

  const body = document.createElement('div');
  body.className = 'recommendation-copy';

  addText(body, 'strong', course.code);
  addText(body, 'span', course.title.replace(' (DEMO ONLY)', ''));

  addText(
    body,
    'small',
    isEligible
      ? `${course.units} units · Prerequisites met`
      : `Needs: ${escapeGroups(course.missing)}`
  );

  card.append(body);

  return card;
}

async function postJSON(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }

  return data;
}

// Load the course database
fetch('/api/courses')
  .then(response => {
    if (!response.ok) {
      throw new Error();
    }

    return response.json();
  })
  .then(data => {
    courses = data;

    renderCourses(searchInput.value);
    updateSelectionUI();

    catalogStatus.textContent =
      `${courses.length} courses in database`;
  })
  .catch(() => {
    coursesEl.replaceChildren();

    addText(
      coursesEl,
      'p',
      'Could not load the course catalog. Is the server running?',
      'error-message'
    );

    catalogStatus.textContent = 'Catalog unavailable';
  });

// Searching only changes which courses are visible
searchInput.addEventListener('input', event => {
  renderCourses(event.target.value);
});

// Select every course in the database, including hidden courses
document.querySelector('#select-all').addEventListener('click', () => {
  courses.forEach(course => {
    selectedCourses.add(course.code);
  });

  renderCourses(searchInput.value);
  handleSelectionChange();
});

// Clear every completed course selection
document.querySelector('#clear-all').addEventListener('click', () => {
  selectedCourses.clear();

  renderCourses(searchInput.value);
  handleSelectionChange();
});

// Request course recommendations
document.querySelector('#recommend').addEventListener('click', async () => {
  const button = document.querySelector('#recommend');
  const requestVersion = selectionVersion;

  button.disabled = true;
  button.innerHTML = '<span class="spinner"></span> Checking...';

  resultsEl.innerHTML = `
    <div class="loading-state">
      Reviewing prerequisites<span class="dots">...</span>
    </div>
  `;

  try {
    const data = await postJSON('/api/recommend', {
      completed: completed()
    });

    // Ignore responses based on outdated course selections
    if (requestVersion !== selectionVersion) {
      return;
    }

    renderRecommendations(data);
  } catch {
    if (requestVersion !== selectionVersion) {
      return;
    }

    resultsEl.innerHTML = `
      <p class="error-message">
        Unable to calculate recommendations. Please try again.
      </p>
    `;

    recommendationStatus.textContent = 'Error';
  } finally {
    button.disabled = false;
    button.innerHTML = '<span>✦</span> Check eligibility';
  }
});

// Request a semester plan
document.querySelector('#build-plan').addEventListener('click', async () => {
  const button = document.querySelector('#build-plan');
  const planResults = document.querySelector('#plan-results');
  const requestVersion = selectionVersion;

  button.disabled = true;
  planResults.hidden = false;

  planResults.innerHTML = `
    <div class="loading-state">
      Building your plan<span class="dots">...</span>
    </div>
  `;

  try {
    const data = await postJSON('/api/plan', {
      completed: completed(),
      maxClasses: Number(
        document.querySelector('#max-classes').value
      ),
      maxUnits: Number(
        document.querySelector('#max-units').value
      )
    });

    // Ignore plans based on outdated course selections
    if (requestVersion !== selectionVersion) {
      return;
    }

    planResults.replaceChildren();

    const heading = document.createElement('div');
    heading.className = 'plan-heading';

    addText(heading, 'strong', 'Suggested semester plan');

    addText(
      heading,
      'span',
      `${data.totalClasses} classes · ${data.totalUnits} units`
    );

    planResults.append(heading);

    data.courses.forEach(course =>
      planResults.append(makeCourseCard(course, true))
    );

    if (!data.courses.length) {
      addText(
        planResults,
        'p',
        'No courses fit the selected limits.',
        'empty-course'
      );
    }
  } catch (error) {
    if (requestVersion !== selectionVersion) {
      return;
    }

    planResults.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});

// Request an AI academic explanation
document.querySelector('#ask').addEventListener('submit', async event => {
  event.preventDefault();

  const button = event.currentTarget.querySelector('button');
  const requestVersion = selectionVersion;

  button.disabled = true;
  button.innerHTML = '<span class="spinner"></span> Thinking...';

  answerEl.hidden = false;
  answerEl.className = 'answer loading-state';

  answerEl.textContent =
    'Reviewing the available course records...';

  try {
    const data = await postJSON('/api/explain', {
      completed: completed(),
      question: document.querySelector('#question').value.trim()
    });

    // Ignore explanations based on outdated course selections
    if (requestVersion !== selectionVersion) {
      return;
    }

    answerEl.className = 'answer';

    answerEl.textContent =
      data.answer || data.error || 'No response returned.';
  } catch (error) {
    if (requestVersion !== selectionVersion) {
      return;
    }

    answerEl.className = 'answer error-message';
    answerEl.textContent = error.message;
  } finally {
    button.disabled = false;
    button.innerHTML = 'Ask advisor <span>→</span>';
  }
});
