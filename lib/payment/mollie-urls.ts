// lib/payment/mollie-urls.ts
// Résolution *robuste* des URLs Mollie (webhook + redirect) par boutique,
// sans jamais retomber sur des variables globales susceptibles de pointer
// vers un autre domaine (ex: Solena).
//
// ENV supportés (suffixés par boutique) :
//   MOLLIE_WEBHOOK_URL_<SLUG>
//   MOLLIE_WEBHOOK_BASE_URL_<SLUG>
//   MOLLIE_REDIRECT_URL_<SLUG>
//   NEXT_PUBLIC_SITE_URL_<SLUG>
//   NEXT_PUBLIC_SITE_DOMAIN_<SLUG>
//   SITE_URL_<SLUG>
//   NGROK_DEV_DOMAIN_<SLUG>
//
// NB: On accepte aussi le suffixe "TICKETMASTER" en alias de "acces-concertS".

type UrlOpts = { locale?: string; shopSlug?: string | null };

function normSlug(slug?: string | null): string | null {
  if (!slug) return null;
  return slug.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
}

function ensureProtocol(u?: string | null): string | undefined {
  if (!u) return undefined;
  return /^https?:\/\//i.test(u) ? u : `https://${u}`;
}

function stripTrailingSlash(u: string) {
  return u.replace(/\/+$/, "");
}

/** Cherche une ENV avec une *liste de suffixes* (priorité à l'ordre donné). */
function pickEnvMany(base: string, suffixes: (string | null | undefined)[]): string | undefined {
  for (const suf of suffixes) {
    if (!suf) continue;
    const key = `${base}_${suf}`;
    const val = process.env[key];
    if (val) return val;
  }
  return undefined;
}

/** Génère la liste de suffixes compatibles pour la boutique (slug + alias). */
function suffixesFor(slug?: string | null): string[] {
  const s = normSlug(slug);
  const out = [s].filter(Boolean) as string[];
  // Aliases utiles pour compat 🔁
  if (s !== "acces-concert") out.push("acces-concert");
  if (s !== "TICKETMASTER") out.push("TICKETMASTER");
  return out;
}

export function getMollieUrls(opts: UrlOpts = {}) {
  const locale = (opts.locale || "fr").startsWith("fr") ? "fr" : (opts.locale || "fr");
  const suf = suffixesFor(opts.shopSlug || process.env.NEXT_PUBLIC_DEFAULT_SHOP_SLUG || "acces-concert");

  // ---------- Redirect ----------
  // ⚠️ Pas de fallback global (ex: MOLLIE_REDIRECT_URL) pour éviter les fuites de domaine.
  const explicitRedirect = ensureProtocol(pickEnvMany("MOLLIE_REDIRECT_URL", suf));

  // Base publique "par boutique"
  const siteUrlBySlug =
    ensureProtocol(pickEnvMany("NEXT_PUBLIC_SITE_URL", suf)) ||
    ensureProtocol(pickEnvMany("NEXT_PUBLIC_SITE_DOMAIN", suf)) ||
    ensureProtocol(pickEnvMany("SITE_URL", suf)) ||
    ensureProtocol(process.env.NEXT_PUBLIC_SITE_URL) ||
    ensureProtocol(process.env.SITE_URL) ||
    "https://www.acces-concert.fr";

  const publicBase = stripTrailingSlash(siteUrlBySlug);
  const redirectDefault = `${publicBase}/${locale}/merci`;
  const redirect = stripTrailingSlash(explicitRedirect || redirectDefault);

  // ---------- Webhook ----------
  // ⚠️ Pas de fallback global (ex: MOLLIE_WEBHOOK_URL) pour éviter les fuites de domaine.
  const explicitWebhook = ensureProtocol(pickEnvMany("MOLLIE_WEBHOOK_URL", suf));

  let webhook = explicitWebhook;
  if (!webhook) {
    const baseExplicit =
      ensureProtocol(pickEnvMany("MOLLIE_WEBHOOK_BASE_URL", suf)) ||
      ensureProtocol(pickEnvMany("SITE_URL", suf)) ||
      ensureProtocol(pickEnvMany("NGROK_DEV_DOMAIN", suf)) ||
      publicBase;

    webhook = `${stripTrailingSlash(baseExplicit || publicBase)}/api/mollie/webhook`;
  }

  return { webhook, redirect };
}
