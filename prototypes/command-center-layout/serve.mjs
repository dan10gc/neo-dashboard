// PROTOTYPE, throwaway. Run: node prototypes/command-center-layout/serve.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
const port = 5160, files = { '/': ['index.html', 'text/html'], '/app.html': ['app.html', 'text/html'], '/data.js': ['data.js', 'text/javascript'] };
createServer((q, r) => { const f = files[q.url.split('?')[0]]; if (!f) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', f[1] + '; charset=utf-8'); r.setHeader('cache-control', 'no-store'); r.end(readFileSync(new URL(f[0], import.meta.url))); })
  .listen(port, '0.0.0.0', () => { console.log(`This Mac: http://localhost:${port}`);
    for (const a of Object.values(networkInterfaces())) for (const i of a) if (i.family === 'IPv4' && !i.internal) console.log(`Phone: http://${i.address}:${port}`); });
