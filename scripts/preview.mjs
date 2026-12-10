import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT || 4321);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

const ratingStore = new Map();
try {
  const articles = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'articles.json'), 'utf8'));
  for (const a of articles) {
    const count = Number(a.ratingCount || 10);
    const val = Number(a.ratingValue || 4.8);
    ratingStore.set(a.slug, { sum: val * count, count });
  }
} catch (_) {}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  // Local API simulations matching Cloudflare Pages Functions
  if (url.pathname === '/api/rate' && req.method === 'POST') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    try {
      const body = JSON.parse(raw || '{}');
      const slug = String(body.slug || 'default');
      const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
      const cur = ratingStore.get(slug) || { sum: 48, count: 10 };
      cur.sum += rating;
      cur.count += 1;
      ratingStore.set(slug, cur);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, slug, ratingValue: Number((cur.sum / cur.count).toFixed(1)), ratingCount: cur.count }));
    } catch (_) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON' }));
    }
    return;
  }

  if (url.pathname === '/api/subscribe' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  // Simulated Geo-IP root routing (?geo=IN or ?geo=US)
  if (url.pathname === '/' && url.searchParams.has('geo')) {
    const geo = url.searchParams.get('geo').toUpperCase();
    res.writeHead(302, { Location: geo === 'IN' ? '/hi/' : '/en/' });
    res.end();
    return;
  }

  let filePath = path.join(DIST, decodeURIComponent(url.pathname));
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`StrataDispatch preview server running at http://127.0.0.1:${PORT}/en/`);
});
