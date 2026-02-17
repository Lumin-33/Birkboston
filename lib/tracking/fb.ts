/* eslint-disable react-hooks/rules-of-hooks */
/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/tracking/fb.ts
"use client";

import { useEffect } from "react";
import { FB_BY_NAMESPACE } from "./namespaces";
import { readFbpFbcClient } from "./fb-cookies";

export type TrackingNamespace = keyof typeof FB_BY_NAMESPACE | string;
export type FBEventName =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "AddPaymentInfo"
  | "Purchase"
  | "Lead"
  | "Search";

type TrackExtra = {
  eventId?: string;
  email?: string;
  phone?: string;
  fbp?: string;
  fbc?: string;
  eventSourceUrl?: string;
  shopSlug?: string;
  templateSlug?: string;
  firstName?: string;
  lastName?: string;
  userId?: string;
  zip?: string;
  city?: string;
  country?: string;
  state?: string;
};

export function fbqReady() {
  return typeof window !== "undefined" && typeof (window as any).fbq === "function";
}

const EVENT_PREFIX: Record<FBEventName, string> = {
  PageView: "PV",
  ViewContent: "VC",
  AddToCart: "ATC",
  InitiateCheckout: "IC",
  AddPaymentInfo: "API",
  Purchase: "PUR",
  Lead: "LED",
  Search: "SEA",
};

export const genEventId = (prefix = "fb") =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function toNum(v: any): number | undefined {
  if (v == null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function normalizeContentIds(params: Record<string, any>): string[] | undefined {
  const ids = params?.content_ids;
  if (Array.isArray(ids)) return ids.filter(Boolean).map((x) => String(x));
  if (ids != null) return [String(ids)];

  const contents = Array.isArray(params?.contents) ? params.contents : [];
  const fromContents = contents
    .map((c) => (c?.id != null ? String(c.id) : null))
    .filter(Boolean) as string[];
  if (fromContents.length) return fromContents;

  const single =
    params?.productId ?? params?.id ?? params?.sku ?? params?.product_id ?? null;
  return single != null ? [String(single)] : undefined;
}

function normalizeContents(params: Record<string, any>) {
  const contents = Array.isArray(params?.contents) ? params.contents : undefined;
  if (!contents) return undefined;
  const arr = contents
    .map((c) => {
      const id = c?.id != null ? String(c.id) : undefined;
      if (!id) return null;
      const quantity = toNum(c?.quantity ?? c?.qty);
      const item_price = toNum(c?.item_price ?? c?.price ?? c?.price_eur);
      return {
        id,
        ...(quantity != null ? { quantity } : {}),
        ...(item_price != null ? { item_price } : {}),
      };
    })
    .filter(Boolean);
  return arr.length ? arr : undefined;
}

/* ---------- helpers ---------- */
function normalizeEventName(name: FBEventName | string): FBEventName | string {
  const n = String(name || "").trim();
  const lower = n.toLowerCase();
  if (
    ["purchase", "achat", "order_completed", "ordercomplete", "completedpurchase", "completepayment"].includes(lower)
  ) {
    return "Purchase";
  }
  return n;
}

/** Récupère un éventuel test_event_code (URL > localStorage). */
function resolveTestEventCode(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const sp = new URLSearchParams(window.location.search);
    const fromUrl = sp.get("test_event_code") || sp.get("testEventCode") || "";
    if (fromUrl) {
      try {
        localStorage.setItem("fb-test-event-code", fromUrl);
      } catch {}
      return fromUrl;
    }
    try {
      const fromLS = localStorage.getItem("fb-test-event-code") || "";
      return fromLS || undefined;
    } catch {
      return undefined;
    }
  } catch {
    return undefined;
  }
}

/* ---------- anti-doublon léger (3s) ---------- */
function shouldSendNow(eventName: FBEventName, params: Record<string, any>) {
  try {
    if (typeof window === "undefined") return true;
    const ids = normalizeContentIds(params)?.join(",") || "";
    const val = toNum(params.value) ?? 0;
    const key = `fb_dedup:${eventName}:${ids}:${val}`;
    const now = Date.now();
    const last = Number(localStorage.getItem(key) || "0");
    if (now - last < 3000) return false; // < 3s → on ignore
    localStorage.setItem(key, String(now));
    return true;
  } catch {
    return true;
  }
}

/* ---------- main ---------- */
export async function trackFb(
  namespace: TrackingNamespace,
  eventName: FBEventName,
  params: Record<string, any> = {},
  extra?: string | TrackExtra
) {
  const cfg = (FB_BY_NAMESPACE as any)[namespace] || {};
  const opts: TrackExtra = typeof extra === "string" ? { eventId: extra } : (extra || {});

  if (!shouldSendNow(eventName, params)) {
    // eslint-disable-next-line no-console
    console.log("[FB][dedup] skipped", { eventName, params });
    return;
  }

  const prefix = EVENT_PREFIX[eventName] || "fb";
  const event_id = opts.eventId || genEventId(prefix);

  const { fbp: cookieFbp, fbc: cookieFbc } = readFbpFbcClient();
  const fbp = (opts.fbp ?? cookieFbp) || undefined;
  const fbc = (opts.fbc ?? cookieFbc) || undefined;

  const event_source_url =
    opts.eventSourceUrl ??
    (typeof window !== "undefined" ? window.location.href : undefined);

  const content_ids = normalizeContentIds(params);
  const contents = normalizeContents(params);
  const value = toNum(params.value);
  const currency = params.currency || "EUR";
  const num_items =
    toNum(params.num_items) ??
    (Array.isArray(contents)
      ? contents.reduce((acc: number, c: any) => acc + (Number(c?.quantity) || 0), 0) || undefined
      : undefined);

  const stdEventName = normalizeEventName(eventName) as FBEventName;

  // NEW: test_event_code (permet d'apparaitre dans Test Events côté CAPI et, si besoin, Pixel)
  const test_event_code = resolveTestEventCode();

  // ---- Pixel client
  if (fbqReady() && cfg?.pixelId) {
    try {
      // Si un code de test est présent et pas encore set via l'init, on le set ici (idempotent côté FB).
      if (test_event_code) {
        try {
          (window as any).fbq("set", "test_event_code", test_event_code);
        } catch {}
      }
      (window as any).fbq("track", stdEventName, params, { eventID: event_id });
    } catch {
      /* noop */
    }
  }

  // CAPI via route interne
  try {
    const body = {
      namespace,
      eventName: stdEventName,
      event_id,
      event_source_url,
      action_source: params.action_source || "website",
      value,
      currency,
      orderId: params.orderId ?? params.order_id,
      content_category: params.content_category ?? params.category,
      content_name: params.content_name ?? params.name ?? params.title,
      content_type: params.content_type ?? "product",
      content_ids,
      contents,
      num_items,
      email: opts.email,
      phone: opts.phone,
      firstName: opts.firstName,
      lastName: opts.lastName,
      userId: opts.userId,
      zip: opts.zip,
      city: opts.city,
      state: opts.state,
      country: opts.country,
      fbp,
      fbc,
      shopSlug: opts.shopSlug,
      templateSlug: opts.templateSlug,

      // NEW: propage au backend pour Test Events CAPI
      ...(test_event_code ? { test_event_code } : {}),
    };

    await fetch("/api/fb-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify(body),
      // credentials: "same-origin" // par défaut en same-origin; expliciter si besoin
    });
  } catch { /* noop */ }
}

/* ---------- helpers spécifiques ---------- */
export function initFbTracking(namespace: TrackingNamespace = "acces-concert") {
  if (typeof window === "undefined") return;
  useEffect(() => {
    trackFb(namespace, "PageView", {}, { eventId: genEventId("PV") });
  }, [namespace]);
}

export function trackSearch(
  query: string,
  namespace: TrackingNamespace = "acces-concert"
) {
  const eventId = genEventId("SEARCH");
  return trackFb(
    namespace,
    "Search",
    { content_type: "search", content_name: query },
    { eventId }
  );
}
