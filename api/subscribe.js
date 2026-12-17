const subHits = new Map();
const ALLOWED_ORIGINS = new Set(['https://stratadispatch.vercel.app', 'http://127.0.0.1:4321', 'http://localhost:4321']);

function getTrustedIp(req) {
  return String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || 'anon').split(',')[0].trim();
}

function checkRateLimit(req) {
  const ip = getTrustedIp(req);
  const now = Date.now();
  if (subHits.size > 500) subHits.clear();
  const hits = (subHits.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 10) return false;
  hits.push(now);
  subHits.set(ip, hits);
  return true;
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  if (origin) res.setHeader('Access-Control-Allow-Origin', origin);

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!checkRateLimit(req)) {
    return res.status(429).json({ error: 'Too many requests' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const email = String(body.email || '').trim().toLowerCase().slice(0, 160);
    const lang = body.lang === 'hi' ? 'hi' : 'en';

    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }

    return res.status(200).json({ ok: true, email, lang });
  } catch (_) {
    return res.status(400).json({ error: 'Invalid request payload' });
  }
}
