export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  // Only auto-route on root '/' so explicit /en/, /hi/, /assets/, and /api/ work cleanly
  if (url.pathname === '/') {
    const cookieHeader = request.headers.get('Cookie') || '';
    const langMatch = cookieHeader.match(/(?:^|;\s*)sd_lang=(en|hi)/);
    let targetLang = langMatch ? langMatch[1] : '';

    if (!targetLang) {
      const country = (request.headers.get('CF-IPCountry') || request.cf?.country || '').toUpperCase();
      const acceptLang = (request.headers.get('Accept-Language') || '').toLowerCase();
      if (country === 'IN' || acceptLang.startsWith('hi')) {
        targetLang = 'hi';
      } else {
        targetLang = 'en';
      }
    }

    const redirectUrl = new URL(`/${targetLang}/`, url.origin);
    return Response.redirect(redirectUrl.toString(), 302);
  }

  return next();
}
