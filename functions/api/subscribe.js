export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const lang = body.lang === 'hi' ? 'hi' : 'en';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: 'Invalid email address' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const kv = context.env?.RATINGS_KV;
    if (kv) {
      await kv.put(`sub:${email}`, JSON.stringify({ email, lang, subscribedAt: new Date().toISOString() }));
    }

    return new Response(JSON.stringify({ ok: true, email, lang }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (_) {
    return new Response(JSON.stringify({ error: 'Invalid request' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
