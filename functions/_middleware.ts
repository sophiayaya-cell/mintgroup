interface PagesContext {
  request: Request;
  next: () => Promise<Response>;
}

const hasFileExtension = (pathname: string) =>
  /\.[a-z0-9]{2,8}$/i.test(pathname);

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, next } = context;
  const url = new URL(request.url);
  const forwardedProto = request.headers.get('x-forwarded-proto');

  // Force one secure, canonical host/protocol for every public request.
  if (url.protocol === 'http:' || forwardedProto === 'http') {
    const secureUrl = new URL(url.pathname + url.search, `https://${url.host}`);
    return Response.redirect(secureUrl.toString(), 301);
  }

  // Chinese is the default locale, but the public root must not be a
  // meta-refresh/noindex page. Redirect it at the edge instead.
  if (url.pathname === '/') {
    return Response.redirect(new URL('/zh/', url.origin).toString(), 301);
  }

  // Normalise page URLs once, using a permanent redirect. API routes and
  // static assets are intentionally excluded.
  if (
    !url.pathname.startsWith('/api/') &&
    !url.pathname.endsWith('/') &&
    !hasFileExtension(url.pathname)
  ) {
    return Response.redirect(
      new URL(`${url.pathname}/${url.search}`, url.origin).toString(),
      301
    );
  }

  return next();
}
