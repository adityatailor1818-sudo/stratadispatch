export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const slug = String(body.slug || '').slice(0, 120);
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));

    if (!slug) {
      return res.status(400).json({ error: 'Missing article slug' });
    }

    return res.status(200).json({
      ok: true,
      slug,
      ratingValue: rating,
      ratingCount: 1
    });
  } catch (_) {
    return res.status(400).json({ error: 'Invalid JSON payload' });
  }
}
