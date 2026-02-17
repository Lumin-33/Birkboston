// app/api/remind-abandoned/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service-client";
import dayjs from "dayjs";
import { renderAbandonedEticketReminderEmail } from "@/lib/email/templates/remind-abandoned";

export const runtime = "nodejs";

/* ──────────────────────────────
 * Helpers
 * ────────────────────────────── */
function ensureStr(x: any) {
  return typeof x === "string" ? x : x == null ? "" : String(x);
}

const targetStatuses = ["initiated", "expired", "canceled"];


// Create a URL-friendly slug (remove diacritics, lowercase, keep a-z0-9, dash separate)
function slugify(input?: string | null) {
  const s = (input || "")
    .normalize("NFD")
    // @ts-ignore – use Unicode property escape to drop diacritics where supported
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return s;
}

function isAuthorized(req: NextRequest): boolean {
  const norm = (s: string | null | undefined) =>
    (s ?? "").trim().replace(/^['"]|['"]$/g, "");
  const headerSecret = norm(
    req.headers.get("x-cron-secret") ||
    req.headers.get("x-send-email-secret")
  );
  const auth = req.headers.get("authorization") || "";
  const bearer = norm(
    auth.toLowerCase().startsWith("bearer ") ? auth.slice(7) : ""
  );
  const expectedCron = norm(process.env.CRON_SECRET);
  const expectedEmail = norm(process.env.SEND_EMAIL_SECRET);
  const candidates = [expectedCron, expectedEmail].filter(Boolean);
  if (candidates.length === 0) return false;
  return candidates.includes(headerSecret) || candidates.includes(bearer);
}

/* ──────────────────────────────
 * Handler principal
 * ────────────────────────────── */
export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServiceClient();
  const { searchParams } = new URL(req.url);
  const emailParam = ensureStr(searchParams.get("email")).trim();
  const orderParam = ensureStr(searchParams.get("order")).trim();
  const brandParam = ensureStr(searchParams.get("brand")).trim().toLowerCase();
  const localeParam = ensureStr(searchParams.get("locale")).trim().toLowerCase();
  const force = /^(1|true|yes)$/i.test(ensureStr(searchParams.get("force")));
  const dry = /^(1|true|yes)$/i.test(ensureStr(searchParams.get("dry")));
  const immediate = /^(1|true|yes)$/i.test(ensureStr(searchParams.get("immediate")));
  const useLocal = /^(1|true|yes)$/i.test(ensureStr(searchParams.get("useLocal")));
  const limitParam = Number(ensureStr(searchParams.get("limit")) || "0");
  const MAX_BATCH = 200;
  const LIMIT = Math.min(MAX_BATCH, Math.max(1, limitParam || 50));

  const now = dayjs();
  const cutoffFirst = now.subtract(10, "minute").toISOString();
  // Make the 2nd reminder interval configurable (defaults to 2 days)
  const parsedDays = Number(process.env.REMIND_ABANDONED_SECOND_DAYS);
  const secondReminderDays = Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : 2;
  const cutoffSecond = now.subtract(secondReminderDays, "day").toISOString();
  const targetStatuses = ["initiated", "expired", "canceled"];

  /* ───────────────
   * Récupération des leads
   * ─────────────── */
  let leads10min: any[] | null = null,
    error10min: any = null;
  let leads7d: any[] | null = null,
    error7d: any = null;

  if (immediate && orderParam) {
    // Immediate mode should not miss due to email mismatch.
    // Strategy: try by order_id with status filter first, then fallback to any status — both WITHOUT email constraint.
    const baseQ = supabase
      .from("checkout_leads")
      .select(`id, email, first_name, products, amount, custom_domain, shop_domain,
        order_id, created_at, last_reminder_sent_at, reminders_count,
        promo_code, discount`)
      .eq("order_id", orderParam)
      .order("created_at", { ascending: false })
      .limit(1);

    let leadsNow: any[] | null = null;
    let errNow: any = null;

    // 1) Prefer leads in the target statuses
    const tryWithStatus = await baseQ.in("status", targetStatuses);
    if (tryWithStatus.data && tryWithStatus.data.length) {
      leadsNow = tryWithStatus.data;
      errNow = tryWithStatus.error || null;
    } else {
      // 2) Fallback: any status for this order_id
      const tryAny = await baseQ;
      leadsNow = tryAny.data || [];
      errNow = tryAny.error || null;
    }

    leads10min = leadsNow || [];
    error10min = errNow || null;
    leads7d = [];
    error7d = null;
  } else if (force && emailParam) {
    const { data: leadsForce, error: errForce } = await supabase
      .from("checkout_leads")
      .select(`id, email, first_name, products, amount, custom_domain, shop_domain,
        order_id, created_at, last_reminder_sent_at, reminders_count,
        promo_code, discount`)
      .in("status", targetStatuses)
      .eq("email", emailParam)
      .order("created_at", { ascending: false })
      .limit(LIMIT);
    leads10min = leadsForce || [];
    error10min = errForce || null;
  } else {
    const q10 = supabase
      .from("checkout_leads")
      .select(`id, email, first_name, products, amount, custom_domain, shop_domain,
        order_id, created_at, last_reminder_sent_at, reminders_count,
        promo_code, discount`)
      .in("status", targetStatuses)
      .is("last_reminder_sent_at", null)
      .lt("created_at", cutoffFirst)
      .order("created_at", { ascending: true })
      .limit(LIMIT);
    const { data: d10, error: e10 } = emailParam ? await q10.eq("email", emailParam) : await q10;
    leads10min = d10 || [];
    error10min = e10 || null;
  }

  if (!force && !(immediate && orderParam)) {
    const q7 = supabase
      .from("checkout_leads")
      .select(`id, email, first_name, products, amount, custom_domain, shop_domain,
        order_id, created_at, last_reminder_sent_at, reminders_count,
        promo_code, discount`)
      .in("status", targetStatuses)
      .eq("reminders_count", 1)
      .lt("last_reminder_sent_at", cutoffSecond)
      .order("last_reminder_sent_at", { ascending: true })
      .limit(LIMIT);
    const { data: d7, error: e7 } = emailParam ? await q7.eq("email", emailParam) : await q7;
    leads7d = d7 || [];
    error7d = e7 || null;
  }

  if (error10min || error7d) {
    return NextResponse.json({ error: error10min || error7d }, { status: 500 });
  }

  const leads = [...(leads10min || []), ...(leads7d || [])].slice(0, LIMIT);
  if (!leads.length) {
    return NextResponse.json({ ok: true, message: "Aucun lead à relancer" });
  }

  /* ───────────────
   * Prévisualisation (dry run)
   * ─────────────── */
  if (dry) {
    const previews = leads.map((lead) => ({
      id: lead.id,
      email: lead.email,
      orderId: lead.order_id,
      products: lead.products,
    }));
    return NextResponse.json({ ok: true, dry: true, count: leads.length, previews });
  }

  /* ───────────────
   * Envoi des relances
   * ─────────────── */
  let sentCount = 0;
  let failCount = 0;

  await Promise.all(
    leads.map(async (lead) => {
      try {
        // --- Récupération des produits / événements ---
        let productsArr: any[] = [];
        try {
          productsArr =
            typeof lead.products === "string"
              ? JSON.parse(lead.products)
              : Array.isArray(lead.products)
                ? lead.products
                : [];
        } catch {
          productsArr = [];
        }

        const domain = lead.custom_domain || lead.shop_domain || "acces-concert.fr";
        const isTM = brandParam === "tm" || /freshmode/i.test(domain);

        if (isTM) {
          // TicketsMaster / acces-concert
          const overrideBase =
            process.env.SEND_EMAIL_BASE_URL ||
            process.env.SITE_URL ||
            process.env.NEXT_PUBLIC_SITE_URL ||
            "";
          const isLocalDomain = /(^localhost|127\.0\.0\.1)/.test(domain);
          const base = (useLocal && overrideBase)
            ? overrideBase
            : isLocalDomain && overrideBase
              ? overrideBase
              : domain.startsWith("http")
                ? domain
                : `${isLocalDomain ? "http" : "https"}://${domain}`;
          const publicUrl = base.replace(/\/$/, "");
          const hostForLocale = (() => {
            try {
              return new URL(publicUrl).hostname;
            } catch {
              return (publicUrl.split("//")[1] || domain).split("/")[0];
            }
          })();
          // Locale resolution priority:
          // 1) explicit ?locale=fr|en|es|de|it
          // 2) subdomain prefix (en., es., de., it.)
          // 3) top-level domain mapping (.es -> es, .de -> de, .it -> it, .com/.en -> en)
          // 4) default fr
          const explicit = ["fr", "en", "es", "de", "it"].includes(localeParam) ? (localeParam as "fr" | "en" | "es" | "de" | "it") : null;
          const hostLc = hostForLocale.toLowerCase();
          const tld = (hostLc.split(".").pop() || "").toLowerCase();
          let locale: "fr" | "en" | "es" | "de" | "it";
          if (explicit) {
            locale = explicit;
          } else if (hostLc.startsWith("en.")) {
            locale = "en";
          } else if (hostLc.startsWith("es.")) {
            locale = "es";
          } else if (hostLc.startsWith("de.")) {
            locale = "de";
          } else if (hostLc.startsWith("it.")) {
            locale = "it";
          } else if (tld === "es") {
            locale = "es";
          } else if (tld === "de") {
            locale = "de";
          } else if (tld === "it") {
            locale = "it";
          } else if (tld === "en" || tld === "com") {
            // Consider .com sites as English by default
            locale = "en";
          } else {
            locale = "fr";
          }
          const supportUrl = `${publicUrl}/${locale}/faq`;

          // --- Helpers: resolve event slug using search index (artist + city preferred) ---
          const shopSlug = (process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "acces-concert").toLowerCase();
          // Cache shop ID per-request
          let shopIdCache: string | null = null;
          const getShopId = async (): Promise<string | null> => {
            if (shopIdCache !== null) return shopIdCache;
            const { data: shop, error: shopErr } = await supabase
              .from("shops")
              .select("id, slug")
              .eq("slug", shopSlug)
              .maybeSingle();
            if (shopErr || !shop?.id) {
              return (shopIdCache = null);
            }
            return (shopIdCache = shop.id as unknown as string);
          };
          // Escape for ILIKE
          const sqlLike = (val: string) => `%${val.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
          // Cache resolved slugs by key
          const slugCache = new Map<string, string | null>();
          const resolveSlug = async (artistRaw: string, cityRaw: string, titleRaw: string): Promise<string | null> => {
            const key = `${artistRaw}||${cityRaw}||${titleRaw}`;
            if (slugCache.has(key)) return slugCache.get(key)!;
            const shopId = await getShopId();
            if (!shopId) {
              slugCache.set(key, null);
              return null;
            }
            const artist = ensureStr(artistRaw).trim();
            const city = ensureStr(cityRaw).trim();
            const title = ensureStr(titleRaw).trim();
            // 1) Try artist + city
            if (artist && city) {
              const { data: rows, error } = await supabase
                .from("event_search_index")
                .select("slug, artist, title, city, first_session_at, created_at")
                .eq("shop_id", shopId)
                .ilike("artist", sqlLike(artist))
                .ilike("city", sqlLike(city))
                .order("first_session_at", { ascending: true, nullsFirst: false })
                .limit(1);
              if (!error && rows && rows.length && ensureStr(rows[0].slug)) {
                const out = ensureStr(rows[0].slug);
                slugCache.set(key, out);
                return out;
              }
            }
            // 2) Fallback: artist only
            if (artist) {
              const { data: rows2, error: err2 } = await supabase
                .from("event_search_index")
                .select("slug, artist, title, city, first_session_at, created_at")
                .eq("shop_id", shopId)
                .ilike("artist", sqlLike(artist))
                .order("first_session_at", { ascending: true, nullsFirst: false })
                .limit(1);
              if (!err2 && rows2 && rows2.length && ensureStr(rows2[0].slug)) {
                const out = ensureStr(rows2[0].slug);
                slugCache.set(key, out);
                return out;
              }
            }
            // 3) Last resort: title/name
            if (title) {
              const { data: rows3, error: err3 } = await supabase
                .from("event_search_index")
                .select("slug, artist, title, city, first_session_at, created_at")
                .eq("shop_id", shopId)
                .ilike("title", sqlLike(title))
                .order("first_session_at", { ascending: true, nullsFirst: false })
                .limit(1);
              if (!err3 && rows3 && rows3.length && ensureStr(rows3[0].slug)) {
                const out = ensureStr(rows3[0].slug);
                slugCache.set(key, out);
                return out;
              }
            }
            slugCache.set(key, null);
            return null;
          };

          // 🧩 On mappe tous les événements sélectionnés
          const events = await Promise.all(
            (productsArr || [])
              // Exclure l'assurance des aperçus
              .filter((it: any) => (String(it?.id || '').toLowerCase() !== 'insurance'))
              .map(async (it: any) => {
                // On doit lier vers la page événement TicketsMaster:
                //   /{locale}/freshmode/events/{slug}
                // Utiliser l'index de recherche pour récupérer le slug exact quand nécessaire
                const artist = ensureStr(it.artist);
                const city = ensureStr(it.city);
                const baseTitle = it.title_snapshot || it.name || artist || 'Événement';
                let finalSlug = ensureStr(it.slug) || ensureStr(it.handle);
                if (!finalSlug) {
                  const resolved = await resolveSlug(artist, city, baseTitle);
                  if (resolved) {
                    finalSlug = resolved;
                  } else {
                    // Fallback local slugify to avoid empty link
                    const a = slugify(artist);
                    finalSlug = a || slugify(baseTitle);
                  }
                }
                const eventUrl = `${publicUrl}/${locale}/freshmode/events/${encodeURIComponent(finalSlug)}`;
                const dateVal = it.date_formatted || it.date || it.session_label || '';
                const img = it.image_url_snapshot || it.image || it.image_url || '';
                let priceStr: string | undefined = undefined;
                if (typeof it.price === 'number') {
                  priceStr = `${it.price.toFixed(2)} €`;
                } else if (typeof it.price_cents === 'number') {
                  priceStr = `${(it.price_cents / 100).toFixed(2)} €`;
                }
                return {
                  eventName: baseTitle,
                  date: dateVal,
                  venue: it.venue || '',
                  imageUrl: img,
                  priceEach: priceStr,
                  link: eventUrl,
                };
              })
          );

          // ✅ appel du nouveau template multi-événements
          const html = renderAbandonedEticketReminderEmail({
            publicUrl,
            locale: locale as "fr" | "en" | "es" | "de" | "it",
            supportUrl,
            customerName: lead.first_name ?? undefined,
            // previewText omitted to use locale default
            restoreUrl: `${publicUrl}/${locale}/freshmode/checkout/stripe?orderId=${encodeURIComponent(lead.order_id)}&restore=1`,
            // restoreCtaText omitted to use locale default
            items: events,
          });

          const headers: any = {
            "Content-Type": "application/json",
            "x-shop": domain,
          };
          if (process.env.SEND_EMAIL_SECRET)
            headers["x-send-email-secret"] = process.env.SEND_EMAIL_SECRET;
          if (process.env.SEND_EMAIL_JWT_TOKEN)
            headers["Authorization"] = `Bearer ${process.env.SEND_EMAIL_JWT_TOKEN}`;

          const resp = await fetch(`${publicUrl}/api/send-email`, {
            method: "POST",
            headers,
            body: JSON.stringify({
              to: lead.email,
              subject: locale === 'en'
                ? 'Your tickets are still waiting 🎫'
                : locale === 'es'
                  ? 'Tus entradas aún te esperan 🎫'
                  : locale === 'de'
                    ? 'Ihre Tickets warten noch 🎫'
                    : locale === 'it'
                      ? 'I tuoi biglietti ti stanno ancora aspettando 🎫'
                      : 'Vos billets vous attendent encore 🎫',
              htmlContent: html,
              sender: {
                name: "AccesConcert",
                email: "emailservices@acces-concert.fr",
              },
            }),
          });

          if (!resp.ok) {
            failCount++;
            console.error(`❌ Échec envoi email ${lead.email}: ${resp.status}`);
          } else {
            sentCount++;
            await supabase
              .from("checkout_leads")
              .update({
                last_reminder_sent_at: new Date().toISOString(),
                reminders_count: (lead.reminders_count || 0) + 1,
              })
              .eq("id", lead.id);
          }
        }
      } catch (err) {
        console.error("❌ erreur envoi:", err);
        failCount++;
      }
    })
  );

  return NextResponse.json({
    success: true,
    total: leads.length,
    sent: sentCount,
    failed: failCount,
  });
}
