'use strict';
let exam = null, clock = null, lastWarn = 0, stream = null, starting = false;
const cam = document.createElement('video');
cam.id = 'cam'; cam.muted = cam.autoplay = cam.playsInline = true; cam.hidden = true; cam.setAttribute('aria-label', 'Your camera preview'); document.body.append(cam);
function stopCam() { stream?.getTracks().forEach((t) => t.stop()); stream = null; cam.srcObject = null; cam.hidden = true; }
async function openCam() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    cam.srcObject = stream; cam.hidden = false;
    stream.getVideoTracks()[0].onended = () => warn('the camera stopped');
    return true;
  } catch (err) { return false; }
}
const baseRender = render, baseTeach = views.teach;
const SUBJECTS = ['Mixed', 'Maths', 'Science', 'Social Science', 'Physics', 'Chemistry', 'English'];
let subject = 'Mixed';
const BANK = {
  Maths: ['What is 7 × 8?|56|54|64'],
  Science: ['Which organ pumps blood?|Heart|Lungs|Kidney'],
  'Social Science': ['What is the capital of India?|New Delhi|Mumbai|Kolkata', 'Who was the first Prime Minister of India?|Jawaharlal Nehru|Mahatma Gandhi|B. R. Ambedkar', 'In which year did India become independent?|1947|1950|1942', 'Which is the largest continent?|Asia|Africa|Europe', 'When did the Constitution of India come into effect?|26 January 1950|15 August 1947|2 October 1949'],
  Physics: ['What is the SI unit of force?|Newton|Joule|Watt', 'What is the SI unit of electric current?|Ampere|Volt|Ohm'],
  Chemistry: ['What is the chemical formula of water?|H2O|CO2|O2', 'What is the symbol for sodium?|Na|So|S', 'What is the pH of a neutral solution at 25 °C?|7|0|14', 'What is the atomic number of carbon?|6|12|8', 'Which gas makes up most of the air?|Nitrogen|Oxygen|Carbon dioxide'],
  English: ['Which is the plural of child?|Children|Childs|Childes', 'What is the opposite of ancient?|Modern|Old|Historic', 'Which word is an adjective?|Bright|Quickly|Run'],
};
function questionsFor(name) {
  const fromBank = Object.entries(BANK).flatMap(([sub, rows]) => rows.map((row) => { const [q, ...o] = row.split('|'); const options = shuffle([...o]); return { subject: sub, q, options, answer: options.indexOf(o[0]) }; }));
  const all = [...db.lessons.filter((l) => l.q).map((l) => ({ ...l, subject: l.subject || subjectOf(l.title) })), ...fromBank];
  return shuffle(all.filter((l) => name === 'Mixed' || l.subject === name)).slice(0, 10);
}
const running = () => !!exam && !exam.done;
const mins = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

views.exam = () => exam && exam.done
  ? `<div class="card"><h2>${esc(exam.rec.status)}</h2><p class="big">${exam.rec.score} / ${exam.rec.total}</p><p>Warnings: ${exam.rec.warnings}</p><button data-x="again">Choose another exam</button></div>`
  : `<div class="card"><h2>MCQ exam</h2><p>Choose a subject:</p><div class="row">${SUBJECTS.map((n) => `<button data-subject="${n}" class="${n === subject ? 'on' : ''}">${n}</button>`).join('')}</div><p>Up to 10 questions, one minute each. The app menu is locked until you submit. Leaving this tab or window gives a warning, and the third warning submits your exam. Your teacher can see the warnings.</p><p>📷 ${db.noCam ? 'The camera is not required.' : 'Your camera must be on. You will see the preview; nothing is recorded or sent.'}</p><button class="go" data-x="start">Start exam</button></div>`;
views.teach = () => baseTeach() + `<div class="card"><h2>Exam results</h2>${(db.exams || []).map((r) => `<p>${r.warnings ? '⚠️ ' : ''}<b>${esc(r.name)}</b>, ${esc(r.subject || 'Mixed')}: ${r.score}/${r.total}, warnings: ${r.warnings}, ${esc(r.status)}</p>`).join('') || '<p>No exams taken on this browser yet.</p>'}</div>`;

render = () => {
  if (!running()) return baseRender();
  $('#bar').innerHTML = '<span class="logo">Exam in progress</span><button data-act="panel">Accessibility</button>';
  $('#view').innerHTML = `<div class="card"><p class="big" id="clock">${mins(exam.left)}</p><p><b>${esc(exam.rec.subject)} exam</b></p><p role="alert"><b>${exam.rec.warnings ? `⚠️ Warning ${exam.rec.warnings} of 3: ${exam.reason}.` : 'Stay on this tab.'}</b></p></div>`
    + exam.qs.map((l, i) => `<fieldset class="card"><legend><b>${i + 1}. ${esc(l.q)}</b></legend>${l.options.map((o, n) => `<p><label><input type="radio" style="width:auto" name="x${i}" data-q="${i}" value="${n}" ${exam.ans[i] === n ? 'checked' : ''}> ${esc(o)}</label></p>`).join('')}</fieldset>`).join('')
    + '<button class="go" data-x="submit">Submit exam</button>';
};

function finish(status) {
  if (!running()) return;
  clearInterval(clock); stopCam(); exam.done = true;
  exam.rec.score = exam.qs.filter((l, i) => exam.ans[i] === l.answer).length;
  exam.rec.status = status;
  user.xp += exam.rec.score * 5; save(); render(); window.scrollTo(0, 0);
}
function warn(reason) {
  if (!running() || Date.now() - lastWarn < 1500) return;
  lastWarn = Date.now(); exam.reason = typeof reason === 'string' ? reason : 'you left the exam'; exam.rec.warnings++; save();
  toast('⚠️ Exam warning!');
  if (exam.rec.warnings >= 3) finish('Submitted automatically after 3 warnings'); else render();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) warn(); });
window.addEventListener('blur', () => warn());
window.addEventListener('beforeunload', (e) => { if (running()) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('change', (e) => { if (running() && e.target.dataset.q) exam.ans[e.target.dataset.q] = +e.target.value; });
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-x]');
  const pick = e.target.closest('[data-subject]');
  if (pick) { subject = pick.dataset.subject; return render(); }
  if (e.target.closest('[data-act="out"]')) { exam = null; stopCam(); }
  if (!b) return;
  if (b.dataset.x === 'again') { exam = null; return render(); }
  if (b.dataset.x === 'submit') return finish('Exam submitted');
  if (starting) return;
  speechSynthesis.cancel();
  starting = true;
  const who = user, hasCam = db.noCam ? false : await openCam();
  starting = false;
  if (user !== who || tab !== 'exam') return stopCam();
  if (!db.noCam && !hasCam) return toast('Allow camera access to start the exam, or ask your teacher.');
  const rec = { subject, name: user.name, score: 0, total: 0, warnings: 0, status: 'Not finished' };
  const qs = questionsFor(subject);
  rec.total = qs.length; (db.exams ||= []).unshift(rec); save();
  exam = { qs, ans: {}, left: qs.length * 60, done: false, rec };
  clock = setInterval(() => { exam.left--; if ($('#clock')) $('#clock').textContent = mins(exam.left); if (exam.left <= 0) finish('Time is up'); }, 1000);
  render(); window.scrollTo(0, 0);
});
