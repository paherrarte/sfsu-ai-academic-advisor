const coursesEl = document.querySelector('#courses');
const resultsEl = document.querySelector('#results');
const answerEl = document.querySelector('#answer');
let courses = [];
function completed() {return [...document.querySelectorAll('input[type=checkbox]:checked')].map(x=>x.value);}
function addText(parent, tag, value, className='') {const el=document.createElement(tag);el.textContent=value;el.className=className;parent.append(el);return el;}
fetch('/api/courses').then(r=>r.json()).then(data=>{
  courses=data;
  courses.forEach(course=>{
    const label=document.createElement('label');const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=course.code;
    label.append(checkbox,document.createTextNode(` ${course.code}: ${course.title}`));coursesEl.append(label);
  });
}).catch(()=>addText(coursesEl,'p','Could not load courses.'));
document.querySelector('#recommend').addEventListener('click',async()=>{
  resultsEl.textContent='Loading...';
  try {const r=await fetch('/api/recommend',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({completed:completed()})});const data=await r.json();resultsEl.replaceChildren();
    data.forEach(course=>{const div=document.createElement('div');div.className='course';addText(div,'strong',`${course.code}: ${course.title}`);addText(div,'p',course.eligible?'Eligible based on stored prerequisites':`Missing: ${course.missing.map(group=>group.join(' OR ')).join(' AND ')}`,course.eligible?'ok':'no');resultsEl.append(div);});
  } catch {resultsEl.textContent='Unable to calculate recommendations.';}
});
document.querySelector('#ask').addEventListener('submit',async e=>{
  e.preventDefault();answerEl.textContent='Thinking...';
  try {const r=await fetch('/api/explain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({completed:completed(),question:document.querySelector('#question').value})});const data=await r.json();answerEl.textContent=data.answer||data.error||'No response';}
  catch {answerEl.textContent='Unable to contact AI service.';}
});
