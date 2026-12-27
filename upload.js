'use strict';
function uploadList() {
  const rows = db.lessons.map((l, i) => (l.deleted || !canDelete(l) ? '' : `<div class="row"><span><b>${esc(l.title)}</b> (${esc(l.subject || 'Class')})${l.by ? ', uploaded by ' + esc(l.by.replace(':', ' ')) : ''}</span><button data-del="${i}">🗑 Delete</button></div>`)).join('');
  return `<div class="card"><h2>${user.role === 'teacher' ? 'All uploads' : 'My uploads'}</h2>${rows || '<p>Nothing uploaded yet.</p>'}</div>`;
}
const uploadForm = () => `<form class="card" data-u="topic"><h2>📤 Upload a topic</h2><label>Subject <select name="subject">${SUBJECTS.slice(1).map((s) => `<option>${s}</option>`).join('')}<option>Other</option></select></label>
  <input name="title" placeholder="Topic name" aria-label="Topic name" required maxlength="80"><label>Text file (.txt or .md)<input type="file" accept=".txt,.md,text/plain" data-u="file"></label>
  <textarea name="text" rows="6" placeholder="Or paste your notes here" aria-label="Notes" required maxlength="12000"></textarea><button class="go">Upload and share</button></form>`;
views.upload = () => uploadForm() + uploadList() + '<p class="card">Your topic appears under Lessons, where you can simplify it or have it read aloud.</p>';
const oldTeach = views.teach;
views.teach = () => uploadForm() + uploadList() + `<div class="card"><h2>📷 Exam camera</h2><label><input type="checkbox" style="width:auto" data-u="cam" ${db.noCam ? '' : 'checked'}> Require the camera during exams</label></div>` + oldTeach();

document.addEventListener('change', (e) => {
  if (e.target.dataset.u === 'cam') { db.noCam = !e.target.checked; save(); }
  if (e.target.dataset.u !== 'file') return;
  const file = e.target.files[0], box = e.target.form.elements.text;
  if (!file) return;
  if (!/\.(txt|md)$/i.test(file.name) || file.size > 50000) return toast('Choose a .txt or .md file under 50 KB.');
  file.text().then((t) => { box.value = t.slice(0, 12000); if (t.length > 12000) toast('Long file: only the first part was added.'); });
});
document.addEventListener('submit', (e) => {
  if (e.target.dataset.u !== 'topic') return;
  const v = Object.fromEntries(new FormData(e.target));
  if (!v.title.trim() || !v.text.trim()) return toast('Add a topic name and notes.');
  db.lessons.push({ subject: v.subject, title: v.title.trim(), text: v.text.trim(), by: user.role + ':' + user.name.toLowerCase() }); save(); render(); toast('Topic uploaded');
});

// Use Gemini for Simplify when a key is connected; otherwise the basic version stays.
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act="simple"]');
  if (!b || (!serverKey && !apiKey)) return;
  const l = db.lessons[b.dataset.i], box = $('#t' + b.dataset.i);
  const contents = [{ role: 'user', parts: [{ text: `Rewrite these ${l.subject || ''} notes on "${l.title}" in simple words for a student, as short bullet points. Keep the facts.\n\n${l.text}` }] }];
  b.disabled = true; toast('AI is simplifying…');
  try {
    const res = await fetch(serverKey ? '/api/chat' : `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      { method: 'POST', headers: serverKey ? { 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body: JSON.stringify({ contents }) });
    const data = await res.json();
    const text = (data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (!res.ok || !text) throw new Error(data.error?.message || 'No reply');
    box.innerHTML = `<div style="white-space:pre-wrap">${esc(text)}</div>`;
  } catch (err) { toast('AI simplify failed, showing the basic version.'); }
  b.disabled = false;
});

// Uploaded topics have no quiz. Teachers can delete any upload; students only their own.
function canDelete(l) { return !l.q && (user.role === 'teacher' || l.by === user.role + ':' + user.name.toLowerCase()); }
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-del]');
  if (!b) return;
  const i = +b.dataset.del, l = db.lessons[i];
  if (!l || !canDelete(l) || !confirm(`Delete "${l.title}"? This cannot be undone.`)) return;
  db.lessons[i] = { deleted: true }; // keep the slot so quiz progress stays matched
  speechSynthesis.cancel(); save(); render(); toast('Upload deleted');
});
