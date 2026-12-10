export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const slug = String(body.slug || '').slice(0, 120);
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
    const comment = String(body.comment || '').slice(0, 500);

    if (!slug) {
      return new Response(JSON.stringify({ error: 'Missing article slug' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    let ratingValue = rating;
    let ratingCount = 1;

    // Persist in Cloudflare KV when RATINGS_KV binding is configured
    const kv = context.env?.RATINGS_KV;
    if (kv) {
      const key = `rating:${slug}`;
      const existing = await kv.get(key, { type: 'json' }) || { sum: 0, count: 0, feedback: [] };
      existing.sum += rating;
      existing.count += 1;
      if (comment) {
        existing.feedback = [{ rating, comment, at: new Date().toISOString() }, ...(existing.feedback || [])].slice(0, 25);
      }
      await kv.put(key, JSON.stringify(existing));
      ratingCount = existing.count;
      ratingValue = Number((existing.sum / existing.count).toFixed(1));
    }

    return new Response(JSON.stringify({ ok: true, slug, ratingValue, ratingCount }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Invalid JSON payload' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
