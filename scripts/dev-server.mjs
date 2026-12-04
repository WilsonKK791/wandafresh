// Serveur de développement local : sert le site et les fonctions /api/* comme Netlify.
// Usage : DEMO_MODE=1 node scripts/dev-server.mjs   (puis http://localhost:8888)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import checkout from '../netlify/functions/checkout.mjs';
import reading from '../netlify/functions/reading.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const PORT = Number(process.env.PORT) || 8888;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.task': 'application/octet-stream' };
const ROUTES = { '/api/checkout': checkout, '/api/reading': reading };
const toml = await readFile(join(ROOT, 'netlify.toml'), 'utf8');
const CSP = (/Content-Security-Policy = "([^"]+)"/.exec(toml) || [])[1];

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  process.env.URL = process.env.URL || `http://localhost:${PORT}`;
  const fn = ROUTES[url.pathname];
  if (fn) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = await fn(new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }));
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
    return;
  }
  let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  if (path.endsWith('/')) path += 'index.html';
  try {
    const data = await readFile(join(ROOT, path));
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', ...(CSP ? { 'Content-Security-Policy': CSP } : {}) });
    res.end(data);
  } catch { res.writeHead(404); res.end('Introuvable'); }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
