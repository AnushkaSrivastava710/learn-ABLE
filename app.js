'use strict';
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const KEY = 'learnable-v2';
const seed = {
  users: {}, access: {},
  lessons: [
    { title: 'Photosynthesis', text: 'Photosynthesis is the process by which plants utilize sunlight to produce glucose. They absorb carbon dioxide and release oxygen. Consequently, it is essential for life on Earth.', q: 'Which gas do plants release?', options: ['Oxygen', 'Nitrogen', 'Helium'], answer: 0 },
    { title: 'Fractions', text: 'A fraction represents a part of a whole. The numerator is the top number. The denominator is the bottom number and indicates the total number of equal parts.', q: 'In 3/4, what is the denominator?', options: ['3', '4', '7'], answer: 1 },
    { title: 'The water cycle', text: 'Water evaporates from oceans and lakes. It subsequently condenses into clouds. Eventually it returns as precipitation, for example rain or snow.', q: 'What forms when water vapour condenses?', options: ['Sand', 'Clouds', 'Salt'], answer: 1 },
  ],
  doubts: [{ by: 'Sample learner', q: 'Why is the sky blue?', answers: ['Sunlight scatters off air molecules, and blue scatters more than red.'] }],
};
const subjectOf = (t) => ({ Photosynthesis: 'Science', Fractions: 'Maths', 'The water cycle': 'Science' })[t] || 'Class';
[['Maths','Percentages','A percentage is a part out of 100. So 25% means 25 out of 100.','What is 10% of 90?','9|10|19'],
['Maths','Algebra basics','A letter can stand for an unknown number. To solve x + 5 = 12, subtract 5 from both sides.','If x + 3 = 10, what is x?','13|7|3'],
['Maths','Triangles','The three angles inside a triangle always add up to 180 degrees.','Two angles are 60 and 70. What is the third?','50|60|40'],
['Science','Cells','All living things are made of cells. The nucleus controls what the cell does.','What controls the cell?','Cell wall|Nucleus|Water'],
['Science','States of matter','Matter is commonly solid, liquid or gas. Heating a solid can melt it into a liquid.','What is melting?','Gas to liquid|Solid to liquid|Liquid to solid'],
['English','Nouns and verbs','A noun names a person, place or thing. A verb shows an action or a state.','Which word is a verb?','River|Jump|Happy'],
['English','Past tense','The past tense tells what already happened. Many verbs add -ed, but some change, such as go to went.','What is the past tense of go?','Goed|Went|Gone'],
['Physics','Speed','Speed is the distance travelled divided by the time taken.','A car goes 100 km in 2 hours. Its speed?','200 km/h|50 km/h|102 km/h'],
['Physics','Gravity','Gravity is the force that pulls objects with mass toward each other. It keeps us on the ground.','Which force pulls us down?','Friction|Magnetism|Gravity'],
['Physics','Light','Light travels in straight lines. When it bounces off a mirror, we call it reflection.','Light bouncing off a mirror is?','Reflection|Melting|Gravity']]
.forEach(([subject, title, text, q, o], k) => seed.lessons.push({ subject, title, text, q, options: o.split('|'), answer: [0,1,0,1,1,1,1,1,2,0][k] }));
let db = seed, user = null, tab = 'learn', role = 'student';
try { db = JSON.parse(localStorage.getItem(KEY)) || seed; } catch (e) { /* use sample data */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Progress could not be saved in this browser.'); } };
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.className = 'show'; clearTimeout(t.timer); t.timer = setTimeout(() => (t.className = ''), 2200); }
function confetti() {
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i'); c.className = 'confetti';
    c.style.cssText = `left:${Math.random() * 100}vw;background:${['#ffd23f', '#ff5d73', '#2ee6a6', '#3b2ff5'][i % 4]};animation-delay:${Math.random() * .5}s`;
    document.body.append(c); setTimeout(() => c.remove(), 2400);
  }
}
const award = (p) => { user.xp += p; save(); toast(`+${p} XP`); };
const simplify = (t) => t.replace(/utilize/g, 'use').replace(/Consequently,/g, 'So,').replace(/subsequently/g, 'then').replace(/essential/g, 'very important').replace(/represents/g, 'is').replace(/indicates/g, 'shows').replace(/precipitation/g, 'falling water').split(/(?<=\.)\s+/).map((s) => `<li>${esc(s)}</li>`).join('');

const LOGO = `<svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true"><rect width="48" height="48" rx="14" fill="#5b2bf5"/><path d="M8 17q9-4 16 2 7-6 16-2v19q-9-3-16 2-7-5-16-2z" fill="#fff"/><path d="M24 19v19" stroke="#5b2bf5" stroke-width="2"/><path d="M24 4l2.5 6 6 2-6 2-2.5 5-2.5-5-6-2 6-2z" fill="#ffd23f"/></svg>`;
// original artwork: a rocket of ideas lifting off an open book
const ART = `<svg class="art" viewBox="0 0 400 340" role="img" aria-label="A rocket taking off from an open book, surrounded by stars and planets">
<circle cx="200" cy="170" r="150" fill="#fff" opacity=".16"/>
<g class="float"><circle cx="62" cy="78" r="28" fill="#2ee6a6"/><ellipse cx="62" cy="78" rx="46" ry="11" fill="none" stroke="#ffd23f" stroke-width="6" transform="rotate(-20 62 78)"/></g>
<g class="float late"><circle cx="338" cy="70" r="24" fill="#ffd23f"/><text x="338" y="79" text-anchor="middle" font-size="26" font-weight="900" fill="#17124a">π</text>
<rect x="315" y="175" width="52" height="52" rx="14" fill="#ff5d73"/><text x="341" y="210" text-anchor="middle" font-size="26" font-weight="900" fill="#fff">Aa</text></g>
<g class="float"><path d="M200 34q48 40 34 134h-68q-14-94 34-134z" fill="#fff" stroke="#17124a" stroke-width="5"/><circle cx="200" cy="96" r="18" fill="#5ad1ff" stroke="#17124a" stroke-width="5"/><path d="M167 132l-32 46 35-10zM233 132l32 46-35-10z" fill="#ff5d73" stroke="#17124a" stroke-width="5" stroke-linejoin="round"/><path d="M178 172q22 66 22 66t22-66z" fill="#ffd23f"/></g>
<path d="M45 238q85-35 155 18 70-53 155-18v70q-85-28-155 16-70-44-155-16z" fill="#fff" stroke="#17124a" stroke-width="5" stroke-linejoin="round"/><path d="M200 256v68M70 260q55-12 105 14M70 282q55-12 105 14M330 260q-55-12-105 14M330 282q-55-12-105 14" fill="none" stroke="#17124a" stroke-width="4" stroke-linecap="round"/>
<path d="M115 150l5 13 13 5-13 5-5 13-5-13-13-5 13-5zM285 22l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#ffd23f"/></svg>`;
const views = {
  learn: () => `<div class="grid">${db.lessons.map((l, i) => l.deleted ? '' : `<article class="card"><small>${esc(l.subject || subjectOf(l.title))}</small><h2>${esc(l.title)}${user.done.includes(i) ? ' ✅' : ''}</h2>
    <p id="t${i}">${esc(l.text)}</p><div class="row"><button data-act="simple" data-i="${i}">Simplify</button><button data-act="read" data-i="${i}">Read aloud</button>${canDelete(l) ? `<button data-del="${i}">🗑 Delete</button>` : ''}</div>
    ${l.q ? `<p><b>${esc(l.q)}</b></p><div class="row">${l.options.map((o, n) => `<button data-act="quiz" data-i="${i}" data-n="${n}">${esc(o)}</button>`).join('')}</div>` : ''}</article>`).join('')}</div>`,
  doubts: () => `<form class="card" data-form="doubt"><label>Ask a question<input name="q" required></label><button class="go">Post question</button></form>
    ${db.doubts.map((d, i) => `<article class="card"><h3>${esc(d.q)}</h3><small>Asked by ${esc(d.by)}</small>${d.answers.map((a) => `<p>💬 ${esc(a)}</p>`).join('')}
    <form data-form="answer" data-i="${i}"><input name="a" aria-label="Your answer" placeholder="Help out with an answer" required><button>Post answer</button></form></article>`).join('')}`,
  ranks: () => `<div class="card"><h2>Leaderboard</h2>${Object.values(db.users).filter((u) => u.role === 'student').sort((a, b) => b.xp - a.xp)
    .map((u, i) => `<p>${['🥇', '🥈', '🥉'][i] || '⭐'} <b>${esc(u.name)}</b>, ${u.xp} XP</p>`).join('') || '<p>No learners yet. Sign in as a learner to start.</p>'}</div>`,
  teach: () => `<div class="card"><h2>Class progress</h2>${Object.values(db.users).filter((u) => u.role === 'student').map((u) => `<p>${esc(u.name)}: ${u.done.length} of ${db.lessons.filter((l) => l.q).length} quizzes, ${u.xp} XP</p>`).join('') || '<p>No learners have signed in on this browser yet.</p>'}</div>`,
};

function render() {
  if (!user) {
    $('#bar').innerHTML = `<span class="brand">${LOGO}<span class="logo">Learnable.</span></span><button data-act="panel">Accessibility</button>`;
    $('#view').innerHTML = `<section class="card hero home"><div><h1>Big ideas, your way</h1><p>Read it, hear it, simplify it, play with it. Then show what you know.</p></div>${ART}</section>
      <div class="home2"><form class="card" data-form="login"><h2>Jump in</h2><label>Your name<input name="name" required maxlength="30"></label>
      <div class="row"><button type="button" data-act="role" data-r="student" class="${role === 'student' ? 'on' : ''}">🎒 I’m a learner</button><button type="button" data-act="role" data-r="teacher" class="${role === 'teacher' ? 'on' : ''}">🍎 I’m a teacher</button></div>
      <button class="go">Start learning</button></form>
      <ul class="perks">${[['📚', 'Lessons in simple words'], ['📝', 'Subject exams'], ['🎮', 'Brain games'], ['🤖', 'Study chatbot']].map(([icon, name]) => `<li><span aria-hidden="true">${icon}</span>${name}</li>`).join('')}</ul></div>`;
    return;
  }
  const student = user.role === 'student';
  const tabs = student ? [['learn', 'Lessons'], ['exam', 'Exam'], ['games', 'Games'], ['upload', 'Upload'], ['chat', 'Chatbot'], ['doubts', 'Doubts'], ['ranks', 'Leaderboard']] : [['teach', 'Teach'], ['learn', 'Lessons'], ['games', 'Games'], ['chat', 'Chatbot'], ['doubts', 'Doubts']];
  $('#bar').innerHTML = `<span class="brand">${LOGO}<span class="logo">Learnable.</span></span><nav class="row">${tabs.map(([k, n]) => `<button data-act="tab" data-t="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}<button data-act="panel">Accessibility</button><button data-act="out">Log out</button></nav>`;
  $('#view').innerHTML = `<section class="card hero"><h2>Hi ${esc(user.name)} 👋</h2>${student ? `<p>Level ${Math.floor(user.xp / 100) + 1}, ${user.xp} XP</p><div class="meter"><i style="width:${user.xp % 100}%"></i></div>` : '<p>Publish lessons, answer doubts and follow your class.</p>'}</section>` + views[tab]();
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const { act, i, n, r, t } = b.dataset;
  if (act === 'role') { role = r; document.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b)); }
  if (act === 'tab') { tab = t; render(); }
  if (act === 'out') { user = null; speechSynthesis.cancel(); render(); }
  if (act === 'panel') $('#panel').hidden = !$('#panel').hidden;
  if (act === 'simple') $('#t' + i).innerHTML = `<ul>${simplify(db.lessons[i].text)}</ul>`;
  if (act === 'read') { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(db.lessons[i].text)); }
  if (act === 'quiz') {
    if (+n !== db.lessons[i].answer) return toast('Not yet. Read it again and retry.');
    if (user.role !== 'student' || user.done.includes(+i)) return toast('Correct!');
    user.done.push(+i); award(50); confetti(); render();
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries(new FormData(f));
  if (Object.values(v).some((x) => !x.trim())) return toast('Please fill in every box.');
  const kind = f.dataset.form;
  if (!kind) return;
  if (kind === 'login') {
    const id = role + ':' + v.name.trim().toLowerCase();
    user = db.users[id] ||= { name: v.name.trim(), role, xp: 0, done: [] };
    tab = role === 'student' ? 'learn' : 'teach'; save();
  }
  if (kind === 'doubt') { db.doubts.unshift({ by: user.name, q: v.q, answers: [] }); save(); toast('Question posted'); }
  if (kind === 'answer') { db.doubts[f.dataset.i].answers.push(`${user.name}: ${v.a}`); if (user.role === 'student') award(20); else { save(); toast('Answer posted'); } }
  if (kind === 'lesson') { db.lessons.push({ title: v.title, text: v.text }); save(); toast('Lesson published'); }
  render();
});

$('#panel').className = 'card';
$('#panel').innerHTML = '<b>Accessibility</b>' + [['large', 'Larger text'], ['dys', 'Dyslexia-friendly text'], ['contrast', 'High contrast']]
  .map(([k, n]) => `<label><input type="checkbox" style="width:auto" data-k="${k}"> ${n}</label>`).join('') + '<button data-act="panel">Close</button>';
document.querySelectorAll('[data-k]').forEach((c) => {
  c.checked = !!db.access[c.dataset.k]; document.body.classList.toggle(c.dataset.k, c.checked);
  c.onchange = () => { db.access[c.dataset.k] = c.checked; document.body.classList.toggle(c.dataset.k, c.checked); save(); };
});
render();
