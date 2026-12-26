// PROTOTYPE, throwaway. Serves the page to a phone on the same Wi-Fi and saves the results it sends back.
// Run: node prototypes/command-center-phone/serve.mjs
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
const dir = new URL('.', import.meta.url), port = 5168;
const files = { '/': ['index.html', 'text/html'], '/data.js': ['data.js', 'text/javascript'] };
createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/result') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on('end', () => {
      try {
        const r = JSON.parse(body), name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${r.kind === 'touch' ? 'touch' : 'speed'}.json`;
        mkdirSync(new URL('results/', dir), { recursive: true });
        writeFileSync(new URL('results/' + name, dir), JSON.stringify(r, null, 1));
        console.log('saved results/' + name); res.end('ok');
      } catch { res.statusCode = 400; res.end(); }
    });
    return;
  }
  const f = files[req.url.split('?')[0]];
  if (!f) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', f[1] + '; charset=utf-8'); res.setHeader('cache-control', 'no-store');
  res.end(readFileSync(new URL(f[0], dir)));
}).listen(port, '0.0.0.0', () => {
  console.log(`This Mac: http://localhost:${port}`);
  for (const [n, a] of Object.entries(networkInterfaces())) for (const i of a) if (i.family === 'IPv4' && !i.internal) console.log(`Phone (${n}): http://${i.address}:${port}`);
});
