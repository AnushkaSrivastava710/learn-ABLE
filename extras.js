'use strict';
const MODEL = 'gemini-3.5-flash-lite';
let G = null, timer = null, apiKey = '', chat = [], busy = false, serverKey = false;
if (location.protocol.startsWith('http')) fetch('/api/status').then((r) => r.json()).then((d) => { serverKey = !!d.hasKey; if (user && tab === 'chat') render(); }).catch(() => {});
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const win = (p) => { if (user.role === 'student') award(p); else toast('You won!'); confetti(); };
const stop = () => { clearInterval(timer); G = null; };
const WORDS = [['PLANET', 'It orbits a star'], ['ENERGY', 'Ability to do work'], ['NUMBER', 'Used for counting'], ['ADVERB', 'Describes a verb'], ['OXYGEN', 'We breathe it'], ['FRICTION', 'Resists sliding']];

const start = {
  memory: () => ({ type: 'memory', cards: shuffle([...'🚀🧠🔬📚🌍🎨🚀🧠🔬📚🌍🎨']), open: [], found: [], moves: 0 }),
  sprint: () => { const g = { type: 'sprint', left: 30, score: 0 }; next(g); timer = setInterval(() => { g.left--; if (g.left <= 0) { clearInterval(timer); g.over = true; if (g.score) win(g.score * 5); } if (tab === 'games') render(); }, 1000); return g; },
  word: () => { const [w, hint] = WORDS[Math.floor(Math.random() * WORDS.length)]; let mix; do { mix = shuffle([...w]).join(''); } while (mix === w); return { type: 'word', w, hint, mix }; },
  slide: () => { const t = [1, 2, 3, 4, 5, 6, 7, 8, 0]; let gap = 8, last; for (let k = 0; k < 40 || t[8] === 0 && t[0] === 1; k++) { const n = near(gap).filter((x) => x !== last); const m = n[Math.floor(Math.random() * n.length)]; [t[gap], t[m]] = [t[m], t[gap]]; last = gap; gap = m; } return { type: 'slide', t, moves: 0 }; },
};
function near(i) { return [i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].filter((x) => x >= 0 && x < 9); }
function next(g) { const a = 2 + Math.floor(Math.random() * 11), b = 2 + Math.floor(Math.random() * 11), mul = Math.random() < .5; g.q = `${a} ${mul ? '×' : '+'} ${b}`; const ans = mul ? a * b : a + b; g.ans = ans; g.opts = shuffle([ans, ans + 1, ans - 2, ans + 10]); }

const boards = {
  memory: () => `<p>Find all the pairs. Moves: ${G.moves}</p><div class="board">${G.cards.map((c, i) => { const up = G.open.includes(i) || G.found.includes(i); return `<button data-g="card" data-i="${i}" aria-label="${up ? c : 'Hidden card'}">${up ? c : '?'}</button>`; }).join('')}</div>`,
  sprint: () => G.over ? `<p class="big">Time! Score: ${G.score}</p>` : `<p>⏱ ${G.left}s, score ${G.score}</p><p class="big">${G.q}</p><div class="row">${G.opts.map((o) => `<button data-g="ans" data-i="${o}">${o}</button>`).join('')}</div>`,
  word: () => G.over ? `<p class="big">${G.w} 🎉</p>` : `<p>Unscramble. Hint: ${G.hint}</p><p class="big">${G.mix}</p><form data-g="word"><input name="w" aria-label="Your word" autocomplete="off" required><button class="go">Check</button></form>`,
  slide: () => `<p>Put 1 to 8 in order, gap last. Moves: ${G.moves}${G.over ? '. Solved! 🎉' : ''}</p><div class="board three">${G.t.map((n, i) => n ? `<button data-g="tile" data-i="${i}">${n}</button>` : '<span></span>').join('')}</div>`,
};
views.games = () => `<div class="row">${[['memory', '🧠 Memory match'], ['sprint', '⚡ Maths sprint'], ['word', '🔤 Word scramble'], ['slide', '🧩 Number puzzle']].map(([k, n]) => `<button data-g="start" data-i="${k}" class="${G && G.type === k ? 'on' : ''}">${n}</button>`).join('')}</div><div class="card">${G ? boards[G.type]() : '<p>Pick a game to train your brain.</p>'}</div>`;

views.chat = () => !apiKey && !serverKey ? `<form class="card" data-g="key"><h2>Connect the study chatbot</h2><p>Paste your own Gemini API key from Google AI Studio (aistudio.google.com/apikey). It is forgotten when you log out or reload.</p><input type="password" name="key" aria-label="API key" required autocomplete="off"><button class="go">Connect</button></form>`
  : `<div class="card"><div class="chat" id="chat" aria-live="polite">${chat.map((m) => `<p class="msg ${m.role === 'user' ? 'me' : ''}">${esc(m.parts[0].text)}</p>`).join('') || '<p>Ask me about any lesson.</p>'}${busy ? '<p class="msg">Thinking…</p>' : ''}</div><form data-g="ask"><input name="m" aria-label="Message" required autocomplete="off"><button class="go">Send</button> <button type="button" data-g="forget">${serverKey ? 'Clear chat' : 'Remove key'}</button></form></div>`;

async function ask(text) {
  if (busy) return toast('Wait for the reply first.');
  const history = chat, turn = { role: 'user', parts: [{ text }] };
  history.push(turn); busy = true; render();
  try {
    const res = serverKey ? await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: history }) }) : await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ system_instruction: { parts: [{ text: 'You are a friendly study helper for students. Explain simply and briefly. Keep content suitable for school.' }] }, contents: history }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || `Error ${res.status}`);
    const reply = (data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
    if (!reply) throw new Error('No reply came back. Try rewording.');
    history.push({ role: 'model', parts: [{ text: reply }] });
  } catch (err) { history.pop(); if (history === chat) toast('Chatbot: ' + err.message); }
  busy = false;
  if (user && tab === 'chat') { render(); $('#chat') && ($('#chat').scrollTop = 1e6); }
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]');
  if (a && a.dataset.act === 'tab') { stop(); render(); if ($('#chat')) $('#chat').scrollTop = 1e6; }
  if (a && a.dataset.act === 'out') { stop(); apiKey = ''; chat = []; }
  const b = e.target.closest('button[data-g]'); if (!b) return;
  const k = b.dataset.g, i = b.dataset.i;
  if (k === 'forget') { apiKey = ''; chat = []; }
  if (k === 'start') { stop(); G = start[i](); }
  if (k === 'card' && G.open.length < 2 && !G.open.includes(+i) && !G.found.includes(+i)) {
    G.open.push(+i);
    if (G.open.length === 2) {
      G.moves++; const g = G, [x, y] = g.open;
      if (g.cards[x] === g.cards[y]) { g.found.push(x, y); g.open = []; if (g.found.length === 12) win(40); }
      else setTimeout(() => { g.open = []; if (G === g && tab === 'games') render(); }, 800);
    }
  }
  if (k === 'ans' && !G.over) { if (+i === G.ans) G.score++; else toast('Oops!'); next(G); }
  if (k === 'tile' && !G.over && near(+i).includes(G.t.indexOf(0))) {
    const gap = G.t.indexOf(0); [G.t[gap], G.t[+i]] = [G.t[+i], 0]; G.moves++;
    if (G.t.join('') === '123456780') { G.over = true; win(60); }
  }
  render();
});
document.addEventListener('submit', (e) => {
  const k = e.target.dataset.g; if (!k) return;
  const v = Object.fromEntries(new FormData(e.target));
  if (k === 'key') { apiKey = v.key.trim(); render(); }
  if (k === 'ask' && v.m.trim()) ask(v.m.trim());
  if (k === 'word') { if (v.w.trim().toUpperCase() === G.w) { G.over = true; win(30); render(); } else toast('Not quite, try again.'); }
});
