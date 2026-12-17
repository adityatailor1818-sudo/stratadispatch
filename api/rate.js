const ipHits = new Map();
const ALLOWED_ORIGINS = new Set(['https://stratadispatch.vercel.app', 'http://127.0.0.1:4321', 'http://localhost:4321']);

function getTrustedIp(req) {
  return String(req.headers['x-vercel-forwarded-for'] || req.headers['x-real-ip'] || 'anon').split(',')[0].trim();
}

function checkRateLimit(req) {
  const ip = getTrustedIp(req);
  const now = Date.now();
  if (ipHits.size > 500) ipHits.clear();
  const hits = (ipHits.get(ip) || []).filter((t) => now - t < 60000);
  if (hits.length >= 20) return false;
  hits.push(now);
  ipHits.set(ip, hits);
  return true;
}

function sanitizeText(str = '', max = 300) {
  return String(str).replace(/[<>&"'`]/g, '').trim().slice(0, max);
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
    const slug = sanitizeText(body.slug, 120).replace(/[^a-z0-9-]/gi, '');
    const ratingNum = Number(body.rating);
    const rating = Number.isFinite(ratingNum) ? Math.min(5, Math.max(1, Math.round(ratingNum))) : 5;
    const comment = sanitizeText(body.comment || '', 400);

    if (!slug) {
      return res.status(400).json({ error: 'Invalid article identifier' });
    }

    return res.status(200).json({
      ok: true,
      slug,
      ratingValue: rating,
      ratingCount: 1,
      savedCommentLength: comment.length
    });
  } catch (_) {
    return res.status(400).json({ error: 'Invalid request payload' });
  }
}
