// Keeps the Gemini key out of the browser. Run: node server.js
const http = require('http'), fs = require('fs'), path = require('path');
const MODEL = 'gemini-3.5-flash-lite';
const files = { '/': 'index.html', '/index.html': 'index.html', '/styles.css': 'styles.css', '/app.js': 'app.js', '/extras.js': 'extras.js', '/exam.js': 'exam.js', '/upload.js': 'upload.js' };
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const readKey = () => { try { const k = fs.readFileSync(path.join(__dirname, 'key.txt'), 'utf8').trim(); return k.startsWith('PASTE') ? '' : k; } catch { return ''; } };
const send = (res, code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' }); res.end(body); };

http.createServer((req, res) => {
  // only answer pages opened on this computer
  if (!/^(localhost|127\.0\.0\.1):3000$/.test(req.headers.host)) return send(res, 403, '{}');
  const url = req.url.split('?')[0];
  if (url === '/api/status') return send(res, 200, JSON.stringify({ hasKey: !!readKey() }));
  if (url === '/api/chat' && req.method === 'POST' && req.headers['content-type'] === 'application/json') {
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 100000) req.destroy(); });
    req.on('end', async () => {
      try {
        const { contents } = JSON.parse(body);
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': readKey() },
          body: JSON.stringify({ system_instruction: { parts: [{ text: 'You are a friendly study helper. Explain simply and briefly. Keep content suitable for school.' }] }, contents }),
        });
        send(res, r.status, await r.text());
      } catch { send(res, 500, JSON.stringify({ error: { message: 'Could not reach Gemini. Check your internet.' } })); }
    });
    return;
  }
  if (!Object.hasOwn(files, url)) return send(res, 404, 'Not found', 'text/plain');
  send(res, 200, fs.readFileSync(path.join(__dirname, files[url])), types[path.extname(files[url])]);
}).listen(3000, '127.0.0.1', () => console.log('Open http://localhost:3000  (keep this window open)'));
