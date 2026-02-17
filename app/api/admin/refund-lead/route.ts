/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { stripe } from "@/lib/stripe";
import Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function serviceSupabase() {
  return createClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// Petit helper de réponse JSON
function j(status: number, data: any) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * POST /api/admin/refund-lead
 * Headers:
 *   x-admin-secret: <SECRET>  (sécurité simple côté server)
 *
 * Body JSON:
 * {
 *   "order_id": "tm-xxxx",              // ou lead_human_order_id
 *   "reason": "client request",         // optionnel
 *   "mode": "stripe" | "manual",        // default: "stripe"
 *   "amount_cents": 0 | 12345           // optionnel (si partiel Stripe)
 * }
 */
export async function POST(req: NextRequest) {
  if (!process.env.ADMIN_ACTION_SECRET) {
    return j(500, { error: "ADMIN_ACTION_SECRET not configured" });
  }
  const sec = req.headers.get("x-admin-secret");
  if (sec !== process.env.ADMIN_ACTION_SECRET) {
    return j(401, { error: "Unauthorized" });
  }

  let payload: any;
  try {
    payload = await req.json();
  } catch {
    return j(400, { error: "Invalid JSON" });
  }

  const { order_id, reason, mode = "stripe", amount_cents } = payload || {};
  if (!order_id || typeof order_id !== "string") {
    return j(400, { error: "order_id required" });
  }

  const sb = serviceSupabase();

  // 1) Récupère le lead (par order_id ou lead_human_order_id)
  const { data: lead, error: selErr } = await sb
    .from("checkout_leads" as any)
    .select("*")
    .or(`order_id.eq.${order_id},lead_human_order_id.eq.${order_id}`)
    .maybeSingle();

  if (selErr) return j(500, { error: "Select failed", details: selErr.message });
  if (!lead) return j(404, { error: "Lead not found" });

  // Si déjà remboursé → idempotent
  if (lead.status === "refunded" || lead.refunded_at) {
    return j(200, { ok: true, already: true, lead_id: lead.id });
  }

  let refundId: string | null = null;

  if (mode === "stripe") {
    // 2) Création/refund Stripe si possible
    const paymentIntentId: string | undefined =
      typeof lead.payment_intent === "string"
        ? lead.payment_intent
        : (lead.payment_intent as any)?.id;

    try {
      if (!paymentIntentId && !lead.charge_id) {
        return j(409, { error: "No payment_intent/charge to refund on Stripe", lead_id: lead.id });
      }

      // On privilégie le refund par PaymentIntent (Stripe gère le dernier charge)
      let refund: Stripe.Refund;
      if (paymentIntentId) {
        refund = await stripe.refunds.create({
          payment_intent: paymentIntentId,
          amount: typeof amount_cents === "number" ? amount_cents : undefined,
          reason: reason as any, // "requested_by_customer" | "duplicate" | "fraudulent" (sinon ignore)
        });
      } else {
        refund = await stripe.refunds.create({
          charge: lead.charge_id!,
          amount: typeof amount_cents === "number" ? amount_cents : undefined,
          reason: reason as any,
        });
      }
      refundId = refund.id;
    } catch (e: any) {
      return j(502, { error: "Stripe refund failed", details: e?.message });
    }
  } else {
    // mode = "manual": pas d'appel Stripe, simple marquage
    refundId = `manual-${Date.now()}`;
  }

  // 3) Marquage DB
  const { error: upErr } = await sb
    .from("checkout_leads" as any)
    .update({
      status: "refunded",
      refunded_at: new Date().toISOString(),
      refund_id: refundId,
    } as any)
    .eq("id", lead.id);

  if (upErr) return j(500, { error: "Update failed", details: upErr.message });

  return j(200, {
    ok: true,
    lead_id: lead.id,
    order_id: lead.order_id,
    refund_id: refundId,
    mode,
  });
}