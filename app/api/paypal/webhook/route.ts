// app/api/paypal/webhook/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  const event = await req.json();
  console.log("[PayPal Webhook] Event reçu:", event.event_type);

  let orderId = "";
  let amount = 0;
  let statusPayPal = "";

  try {
    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      orderId =
        event.resource?.purchase_units?.[0]?.custom_id ||
        event.resource?.supplementary_data?.related_ids?.order_id ||
        "";
      amount = parseFloat(event.resource?.amount?.value ?? "0");
      statusPayPal = "paid";
    } else if (event.event_type === "CHECKOUT.ORDER.APPROVED") {
      orderId =
        event.resource?.purchase_units?.[0]?.custom_id ||
        event.resource?.id ||
        "";
      amount = parseFloat(event.resource?.purchase_units?.[0]?.amount?.value ?? "0");
      statusPayPal = "paid";
    }
    console.log(
      "[WEBHOOK PayPal] orderId reçu via PayPal :",
      orderId,
      "event_type :",
      event.event_type,
      "amount:",
      amount
    );
  } catch (err) {
    console.error("[PayPal Webhook] Impossible d'extraire l’orderId:", err);
    return NextResponse.json({ status: "error", err: String(err) }, { status: 400 });
  }

  if (!orderId) {
    return NextResponse.json({ status: "no-order-id" }, { status: 400 });
  }

  const _supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  // 1️⃣ Update checkout_leads
  const { data: leadsArray, error: updateError } = await (supabase as any)
    .from("checkout_leads" as any)
    .update({ status: statusPayPal, amount: amount } as any)
    .eq("order_id", orderId)
    .select("*");

  if (updateError || !leadsArray || !(leadsArray as any[]).length) {
    console.error("❌ Erreur update checkout_leads:", updateError?.message);
    return NextResponse.json({ status: "lead-error" }, { status: 500 });
  }
  const lead = (leadsArray as any[])[0];

  // 2️⃣ Upsert customer
  const { data: customerData, error: customerError } = await (supabase as any)
    .from("customers" as any)
    .upsert(
      {
        email: lead.email,
        name: `${lead.first_name ?? ""} ${lead.last_name ?? ""}`.trim(),
        first_name: lead.first_name ?? null,
        last_name: lead.last_name ?? null,
        address: lead.address ?? null,
        zip: lead.zip ?? lead.postalCode ?? null,
        city: lead.city ?? null,
        country: lead.country ?? null,
        shop_id: lead.shop_id ?? null,
        created_at: new Date().toISOString(),
      } as any,
      { onConflict: "email", ignoreDuplicates: false }
    )
    .select("*")
    .single();

  if (customerError || !customerData) {
    console.error("❌ Erreur upsert customers:", customerError?.message);
    return NextResponse.json({ status: "customer-error" }, { status: 500 });
  }

  // 3️⃣ Upsert order
  const { data: orderInsertData, error: orderInsertError } = await (supabase as any)
    .from("orders" as any)
    .upsert(
      {
        order_id: orderId,
        customer_id: (customerData as any).id,
        shop_id: lead.shop_id,
        status: statusPayPal,
        total: amount,
      } as any,
      { onConflict: "order_id" }
    )
    .select("id")
    .single();

  if (!orderInsertData || orderInsertError) {
    console.error("❌ Erreur insertion orders:", orderInsertError?.message);
    return NextResponse.json({ status: "orders-insert-error" }, { status: 500 });
  }
  const newOrderUuid = (orderInsertData as any).id as string;

  // 4️⃣ Lire pending_order_items
  const { data: pendingItems, error: pendingError } = await (supabase as any)
    .from("pending_order_items" as any)
    .select("*")
    .eq("order_id", orderId);

  if (pendingError) {
    console.error("❌ Erreur lecture pending_order_items:", pendingError.message);
    return NextResponse.json({ status: "pending-error" }, { status: 500 });
  }

  // 5️⃣ Insert order_items avec mapping en nombres (euros)
  for (const item of ((pendingItems as any[]) ?? [])) {
    const p =
      typeof item?.unit_price === "number"
        ? item.unit_price
        : typeof item?.price === "number"
          ? item.price
          : 0;

    const fixedPriceNum = Number(Number(p || 0).toFixed(2));
    const quantity = Number(item?.quantity ?? 1) || 1;
    const totalPriceNum = Number((fixedPriceNum * quantity).toFixed(2));

    // Anti-doublon
    const { data: existing } = await (supabase as any)
      .from("order_items" as any)
      .select("id")
      .eq("order_id", newOrderUuid)
      .eq("product_id", item.product_id ?? null)
      .eq("size", item.size ?? null)
      .maybeSingle();

    if (!existing) {
      const { error: insertError } = await (supabase as any)
        .from("order_items" as any)
        .insert([
          {
            order_id: newOrderUuid,
            product_id: item.product_id ?? null,
            price: fixedPriceNum, // € (nombre)
            title_snapshot: item.title_snapshot ?? "",
            image_url_snapshot: item.image_url_snapshot ?? "",
            size: item.size ?? "",
            quantity,
            unit_price: fixedPriceNum, // € (nombre)
            total_price: totalPriceNum, // € (nombre)
            category: item.category ?? "",
          } as any,
        ]);

      if (insertError) {
        console.error("❌ Erreur insertion order_items:", insertError.message, item);
      }
    }
  }

  // 6️⃣ Mettre à jour le nombre d’articles vendus
  const totalQuantity = ((pendingItems as any[]) ?? []).reduce(
    (sum, it) => sum + (Number(it?.quantity ?? 1) || 1),
    0
  );
  await (supabase as any)
    .from("orders" as any)
    .update({ items_sold: totalQuantity } as any)
    .eq("id", newOrderUuid);

  // 7️⃣ Delete pending_order_items
  await (supabase as any)
    .from("pending_order_items" as any)
    .delete()
    .eq("order_id", orderId);

  // 8️⃣ Incrément promo code si utilisé
  try {
    const { data: leadPromo } = await (supabase as any)
      .from("checkout_leads" as any)
      .select("promo_code")
      .eq("order_id", orderId)
      .maybeSingle();

    const promoCode = (leadPromo as { promo_code?: string | null } | null)?.promo_code ?? null;
    if (promoCode) {
      const { data: promo } = await (supabase as any)
        .from("promo_codes" as any)
        .select("times_used")
        .eq("code", promoCode)
        .single();
      const times = ((promo as { times_used?: number | null } | null)?.times_used ?? 0) + 1;

      await (supabase as any)
        .from("promo_codes" as any)
        .update({ times_used: times } as any)
        .eq("code", promoCode);

      console.log(`✅ Promo code ${promoCode} incrémenté (PayPal)`);
    }
  } catch (e) {
    console.error("❌ Erreur incrément promo_code utilisé (PayPal):", e);
  }

  return NextResponse.json({ status: "ok", orderId });
}
