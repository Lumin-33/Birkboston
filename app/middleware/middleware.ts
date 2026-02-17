import { NextRequest, NextResponse } from 'next/server';

const SHOP_DOMAIN_MAP: Record<string, string> = {
  'freshmode.fr': 'freshmode',
  'www.freshmode.fr': 'freshmode',
};

export function middleware(req: NextRequest) {
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-url', req.url);

  const hostname = req.headers.get('host') || '';
  const shopSlug = SHOP_DOMAIN_MAP[hostname];

  if (shopSlug) {
    // Injecter le slug de la boutique dans l’en-tête
    requestHeaders.set('x-shop-slug', shopSlug);
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|logo.png|favicon.ico).*)'],
};