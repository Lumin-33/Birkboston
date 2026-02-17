// lib/orders/zero-pay.ts
import supabase from "@/lib/supabase/service-client";
// Si tu as déjà des utilitaires d'ordre, réutilise-les ici:
// import { buildEticketForOrder } from "@/lib/eticket"; // si existant
// import { sendOrderConfirmationEticket } from "@/lib/email/buildOrderConfirmationEmail"; // adapte à ton projet

type CreateZeroPayOrderInput = {
  email: string;
  cart: any; // adapte le type à ton panier
  meta?: Record<string, any>;
};

export async function createZeroPayOrder(input: CreateZeroPayOrderInput) {
  const { email, cart, meta } = input;

  // 1) Insère la commande dans ta table existante (à adapter à ton schéma)
  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      email,
      items: cart?.items ?? [],
      total: 0,                 // 0 € payé (couvert par crédit)
      paid_amount: 0,
      currency: cart?.currency ?? "EUR",
      status: "paid",           // déjà payé (via crédit)
      payment_provider: "credit",
      credit_used: cart?.total, // trace l'usage du crédit
      meta: meta ?? {},
    })
    .select("*")
    .single();

  if (error) throw error;

  // 2) (Optionnel) hold seats + émettre e-ticket si tu as déjà ces helpers
  // await buildEticketForOrder(order);
  // await sendOrderConfirmationEticket(order);

  // 3) Retourne une référence
  return { ref: order.id ?? order.reference ?? order.order_ref ?? order.uuid };
}
