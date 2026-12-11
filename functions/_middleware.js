export async function onRequest(context) {
  const { request, next } = context;
  const url = new URL(request.url);

  // Only route '/' based on explicit manual user preference cookie; default always to Global English (/en/)
  if (url.pathname === '/') {
    const cookieHeader = request.headers.get('Cookie') || '';
    const langMatch = cookieHeader.match(/(?:^|;\s*)sd_lang=(en|hi)/);
    const targetLang = langMatch ? langMatch[1] : 'en';
    const redirectUrl = new URL(`/${targetLang}/`, url.origin);
    return Response.redirect(redirectUrl.toString(), 302);
  }

  return next();
}
