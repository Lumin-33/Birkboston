/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-explicit-any */
// middleware.ts
import { NextResponse, type NextRequest } from "next/server";
import { locales, defaultLocale } from "./i18n/config";

const ALLOWED_BOTS_PASS =
  /facebookexternalhit|Facebot|Twitterbot|Slackbot|LinkedInBot|Discordbot|WhatsApp|TelegramBot|vercel-screenshot/i;

const BLOCKED_PATHS = [
  /^\/(fr|en)?\/?getcmd$/i,
  /^\/(fr|en)?\/?cmd$/i,
  /^\/(fr|en)?\/?admin(\/|$)/i,
];

const isDashboardPath = (p: string) => p.startsWith("/dashboard");
const isAPIPath = (p: string) => p.startsWith("/api");
const hasFileExt = (p: string) => /\.\w+$/.test(p);

const normHost = (h?: string | null) =>
  (h || "").toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "");

function pickLocaleFromPath(pathname: string): string | null {
  for (const l of locales) {
    if (pathname === `/${l}` || pathname.startsWith(`/${l}/`)) return l;
  }
  return null;
}

function withFbc(res: NextResponse, fbcToSet: string | null, secure: boolean) {
  if (fbcToSet) {
    res.cookies.set({
      name: "_fbc",
      value: fbcToSet,
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 730, // 2 ans
      secure,
    });
  }
  return res;
}

/* ------------------------------ */
/*   Anti-polling sessions API    */
/* ------------------------------ */
type Hit = { ts: number; count: number };
const gAny = globalThis as any;
gAny.__mwRate ??= new Map<string, Hit>();
gAny.__mwCooldown ??= new Map<string, number>();

const WINDOW_MS = 3000;     // fenêtre 3s
const MAX_HITS = 3;         // max 3 hits par source dans la fenêtre
const COOL_DOWN_MS = 5000;  // 5s de 304 pour calmer

function antiPollingForSessionsAPI(req: NextRequest): NextResponse | null {
  const url = new URL(req.url);
  const { pathname } = url;

  const isSessionsAPI = /^\/api\/dashboard\/events\/[^/]+\/sessions$/i.test(pathname);
  if (!isSessionsAPI) return null;

  const ua = req.headers.get("user-agent") || "-";
  const referer = req.headers.get("referer") || "-";
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    // @ts-ignore
    (req.ip as string | undefined) ||
    "local";

  const key = `${ip}::${referer}::${ua}`;
  const now = Date.now();
  const rate: Map<string, Hit> = gAny.__mwRate;
  const cd: Map<string, number> = gAny.__mwCooldown;

  const h = rate.get(key);
  if (!h || now - h.ts > WINDOW_MS) {
    rate.set(key, { ts: now, count: 1 });
  } else {
    h.count += 1;
    h.ts = now;
    rate.set(key, h);
  }

  const tooFast = (rate.get(key)?.count || 0) > MAX_HITS;
  if (tooFast) cd.set(key, now);

  const start = cd.get(key);
  const inCooldown = !!start && now - start < COOL_DOWN_MS;

  if (inCooldown) {
    const res = new NextResponse(null, { status: 304 });
    res.headers.set("X-Anti-Polling", "sessions-api");
    res.headers.set("X-AP-Rate", `${rate.get(key)?.count || 1}/${WINDOW_MS}ms`);
    res.headers.set("X-AP-Source", key);
    res.headers.set("Cache-Control", "public, max-age=0, s-maxage=5");
    return res;
  }

  const res = NextResponse.next();
  res.headers.set("X-AP-Rate", `${rate.get(key)?.count || 1}/${WINDOW_MS}ms`);
  res.headers.set("X-AP-Source", key);
  res.headers.set("Cache-Control", "public, max-age=0, s-maxage=5");
  return res;
}

export function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const { pathname, search } = url;
  const method = req.method;
  const ua = req.headers.get("user-agent") || "";
  const host = normHost(req.headers.get("x-forwarded-host") || req.headers.get("host"));
  const isSecure = url.protocol === "https:";
  const fbclid = url.searchParams.get("fbclid");
  const fbcToSet = fbclid ? `fb.1.${Math.floor(Date.now() / 1000)}.${fbclid}` : null;

  // 0) CORS preflight
  if (method === "OPTIONS") {
    return withFbc(new NextResponse(null, { status: 204 }), fbcToSet, isSecure);
  }

  // 0.5) Laisse passer immédiatement /api/vercel/drain pour éviter toute redirection
  if (pathname === "/api/vercel/drain") {
    return NextResponse.next();
  }

  // 0.6) IMPORTANT: Protéger les routes /dashboard contre les redirections
  if (isDashboardPath(pathname)) {
    return withFbc(NextResponse.next(), fbcToSet, isSecure);
  }

  // 1) Anti-polling prioritaire
  const ap = antiPollingForSessionsAPI(req);
  if (ap) return withFbc(ap, fbcToSet, isSecure);

  // 2) Bloquages simples
  if (BLOCKED_PATHS.some((rx) => rx.test(pathname))) {
    return withFbc(new NextResponse("Not found", { status: 404 }), fbcToSet, isSecure);
  }

  // 3) Reroute du logo
  if (
    /^\/(fr|en)\/logo-freshmode\.svg$/i.test(pathname) ||
    /^\/(fr|en)\/public\/logo-freshmode\.svg$/i.test(pathname) ||
    /^\/public\/logo-freshmode\.svg$/i.test(pathname)
  ) {
    const next = url.clone();
    next.pathname = "/logo-freshmode.svg";
    return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
  }

  // 4) Laisse passer API/_next/fichiers (sauf sessions déjà traité)
  if (isAPIPath(pathname) || pathname.startsWith("/_next") || hasFileExt(pathname)) {
    return withFbc(NextResponse.next(), fbcToSet, isSecure);
  }

  // 5) Bots whitelisted
  if (ALLOWED_BOTS_PASS.test(ua)) {
    return withFbc(NextResponse.next(), fbcToSet, isSecure);
  }

  // 6) Locale injectée si absente (hors /dashboard)
  const currentLocale = pickLocaleFromPath(pathname);
  if (!isDashboardPath(pathname) && !currentLocale) {
    const next = url.clone();
    next.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
    next.search = search;
    return withFbc(NextResponse.redirect(next), fbcToSet, isSecure);
  }
  const locale = currentLocale || defaultLocale;

  // 7) Routing freshmode/TM — CANON = /freshmode
  const IS_LOCAL = host === "localhost" || host === "127.0.0.1";
  const IS_NGROK = host.includes("ngrok");
  const IS_LUMIN33 = host === "lumin33.fr" || host.endsWith(".lumin33.fr");
  const isTmHost =
    host === "freshmode.fr" ||
    /(^|\.)tickets?master\.fr$/.test(host) ||
    IS_LOCAL ||
    IS_NGROK;

  if (!isDashboardPath(pathname) && (IS_LOCAL || IS_NGROK)) {
    // Pour localhost et ngrok, forcer TOUJOURS vers /fr/freshmode
    // Ignorer les autres shops/slugs

    // /fr -> /fr/freshmode/home
    if (pathname === `/${locale}` || pathname === "/") {
      const next = url.clone();
      next.pathname = `/${locale}/freshmode/home`;
      return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
    }

    // Sinon, réinjecter /freshmode si pas présent
    if (!pathname.includes("/freshmode")) {
      const tail = pathname.replace(new RegExp(`^/${locale}`), "") || "/";
      const next = url.clone();
      next.pathname = `/${locale}/freshmode${tail === "/" ? "/home" : tail}`;
      return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
    }

    // Si déjà /freshmode, laisser passer
    return withFbc(NextResponse.next(), fbcToSet, isSecure);
  }

  if (!isDashboardPath(pathname) && isTmHost) {
    // autoriser ces préfixes, mais on réécrit vers freshmode
    const allowPrefixes = [
      `/${locale}/freshmode`,
      `/${locale}/freshmode`,
      `/${locale}/ticketmaster`,
    ];

    // /fr -> /fr/freshmode/home
    if (pathname === `/${locale}`) {
      const next = url.clone();
      next.pathname = `/${locale}/freshmode/home`;
      return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
    }

    // Alias /ticketmaster -> /freshmode
    if (pathname.startsWith(`/${locale}/ticketmaster`)) {
      const tail = pathname.slice((`/${locale}/ticketmaster`).length) || "";
      const next = url.clone();
      next.pathname = `/${locale}/freshmode${tail || "/home"}`;
      return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
    }

    // Alias /freshmode -> /freshmode  (⚠️ inversion par rapport à l'ancien code)
    if (pathname.startsWith(`/${locale}/freshmode`)) {
      const tail = pathname.slice((`/${locale}/freshmode`).length) || "";
      const next = url.clone();
      next.pathname = `/${locale}/freshmode${tail || "/home"}`;
      return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
    }

    // Injecter le segment canon si autre chose
    if (!allowPrefixes.some((p) => pathname.startsWith(p))) {
      const rest = pathname.replace(new RegExp(`^/${locale}`), "") || "/";
      const next = url.clone();
      next.pathname = rest === "/"
        ? `/${locale}/freshmode/home`
        : `/${locale}/freshmode${rest}`;
      return withFbc(NextResponse.rewrite(next), fbcToSet, isSecure);
    }
  }

  // 7.5) Routing lumin33.fr — Laisse passer les previews et routes normales
  if (!isDashboardPath(pathname) && IS_LUMIN33) {
    // Les previews, privacy, terms et autres routes spéciales passent directement
    const specialPaths = [
      `/${locale}/preview`,
      `/${locale}/privacy`,
      `/${locale}/terms`,
      `/${locale}/demarrer`,
    ];

    if (specialPaths.some((p) => pathname.startsWith(p))) {
      return withFbc(NextResponse.next(), fbcToSet, isSecure);
    }

    // Pour la racine /fr ou /, laisser passer (Next.js gérera la page d'accueil)
    if (pathname === `/${locale}` || pathname === "/") {
      return withFbc(NextResponse.next(), fbcToSet, isSecure);
    }

    // Pour tous les autres chemins, laisser passer normalement
    return withFbc(NextResponse.next(), fbcToSet, isSecure);
  }

  // 8) Par défaut
  return withFbc(NextResponse.next(), fbcToSet, isSecure);
}

export const config = {
  matcher: [
    // API de sessions (anti-polling)
    "/api/dashboard/events/:eventId/sessions",

    // Pages/app - EXCLUT COMPLÈTEMENT /api/vercel/drain
    "/((?!api/vercel/drain)(?!api)(?!_next)(?!_vercel)(?!\\.well-known)(?!.*\\..*)(?!favicon.ico)(?!robots.txt)(?!sitemap.xml).*)",

    // Reroutes logo
    "/(fr|en)/logo-freshmode.svg",
    "/(fr|en)/public/logo-freshmode.svg",
    "/public/logo-freshmode.svg",
  ],
};
