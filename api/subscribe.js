const subHits = new Map();

function checkRateLimit(req) {
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'anon').split(',')[0].trim();
  const now = Date.now();
  const hits = (subHits.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 10) return false;
  hits.push(now);
  subHits.set(ip, hits);
  return true;
}

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');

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
