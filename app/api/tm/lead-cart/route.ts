// app/api/tm/lead-cart/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service-client";

export const runtime = "nodejs";

const HOLD_MS = 8 * 60 * 1000; // 8 minutes, aligns with client default

function ensureStr(x: any) {
  return typeof x === "string" ? x : x == null ? "" : String(x);
}

function safeArray(v: any): any[] {
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    try { const j = JSON.parse(v); return Array.isArray(j) ? j : []; } catch { return []; }
  }
  return [];
}

export async function GET(req: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(req.url);
  const orderId = ensureStr(searchParams.get("orderId") || searchParams.get("order")).trim();
  if (!orderId) {
    return NextResponse.json({ ok: false, error: "orderId required" }, { status: 400 });
  }

  // On tente d'abord par order_id, puis par lead_human_order_id
  let lead: any = null;
  let lastError: any = null;

  const byOrder = await supabase
    .from("checkout_leads" as any)
    .select("id, order_id, lead_human_order_id, created_at, products")
    .eq("order_id", orderId)
    .maybeSingle();

  if (byOrder.error) {
    lastError = byOrder.error;
  } else if (byOrder.data) {
    lead = byOrder.data;
  }

  if (!lead) {
    const byHuman = await supabase
      .from("checkout_leads" as any)
      .select("id, order_id, lead_human_order_id, created_at, products")
      .eq("lead_human_order_id", orderId)
      .maybeSingle();

    if (byHuman.error) {
      lastError = byHuman.error;
    } else if (byHuman.data) {
      lead = byHuman.data;
    }
  }

  if (!lead) {
    console.warn("[TM][LEAD-CART] lead not found for orderId / humanId", {
      orderId,
      lastError,
    });
    return NextResponse.json({ ok: false, error: "LEAD_NOT_FOUND" }, { status: 404 });
  }

  const rawProducts = safeArray((lead as any).products);
  const createdAt = new Date(ensureStr(lead.created_at || new Date().toISOString()));
  const expiresAt = new Date(createdAt.getTime() + HOLD_MS).toISOString();
  const remainingMs = new Date(expiresAt).getTime() - Date.now();
  const expired = remainingMs <= 0;

  type Line = { id: string; name: string; price: number; qty: number };
  type Block = { sessionId: string; sessionLabel: string; lines: Line[]; totalAmount: number };

  const blocksMap = new Map<string, Block>();
  for (const p of rawProducts) {
    const sessionId = ensureStr(p?.session_id || p?.sessionId || p?.sid || "session");
    const sessionLabel = ensureStr(p?.session_label || p?.when || p?.date_formatted || "");
    const catId = ensureStr(p?.category_id || p?.id || p?.category || "cat");
    const name = ensureStr(p?.name || p?.title_snapshot || p?.title || "Billet");
    const qty = Number(p?.qty ?? p?.quantity ?? 0) || 0;
    const priceCents = Number(p?.price_cents ?? Math.round((Number(p?.price) || 0) * 100)) || 0;
    if (qty <= 0 || priceCents <= 0) continue;

    const key = `${sessionId}::${sessionLabel}`;
    let b = blocksMap.get(key);
    if (!b) {
      b = { sessionId, sessionLabel: sessionLabel || sessionId, lines: [], totalAmount: 0 };
      blocksMap.set(key, b);
    }
    const line: Line = { id: catId, name, price: priceCents, qty };
    b.lines.push(line);
    b.totalAmount += priceCents * qty;
  }

  const linesBySession = Array.from(blocksMap.values());
  const totalAmount = linesBySession.reduce((a, b) => a + b.totalAmount, 0);
  const totalQty = linesBySession.reduce((a, b) => a + b.lines.reduce((x, l) => x + l.qty, 0), 0);
  const items = linesBySession.flatMap((b) =>
    b.lines.map((l) => ({ sessionId: b.sessionId, categoryId: l.id, qty: l.qty }))
  );
  const when = linesBySession.map((b) => b.sessionLabel).filter(Boolean).join(" + ");

  const cart = {
    v: 2 as const,
    holdId: null as any,
    items,
    linesBySession,
    totalAmount,
    totalQty,
    event: { artist: "", venueName: "", city: "", image: null },
    when,
    expiresAt,
  };

  return NextResponse.json({
    ok: true,
    cart,
    rawProducts,
    expiresAt,
    expired,
    remainingSeconds: Math.max(0, Math.floor(remainingMs / 1000)),
  });
}
