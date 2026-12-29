// PROTOTYPE, throwaway. Run: node prototypes/command-center-timeline/serve.mjs
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
const dir = new URL('.', import.meta.url), port = 5172;
const files = { '/': ['index.html', 'text/html'], '/app.html': ['app.html', 'text/html'], '/data.js': ['data.js', 'text/javascript'] };
createServer((req, res) => {
  const f = files[req.url.split('?')[0]];
  if (!f) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', f[1] + '; charset=utf-8'); res.setHeader('cache-control', 'no-store');
  res.end(readFileSync(new URL(f[0], dir)));
}).listen(port, '0.0.0.0', () => {
  console.log(`This Mac: http://localhost:${port}`);
  for (const a of Object.values(networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`Phone: http://${a.address}:${port}`);
});
