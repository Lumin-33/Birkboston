/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/email/notifications.ts
import { getServerSupabaseClient } from "@/lib/supabase/server-client";
import { generateOrderConfirmationEmail } from "@/lib/email/templates/order-confirmation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

// ✅ Expéditeur "platform / dashboard"
const DASHBOARD_SHOP_SLUG = "dashboard";
const ADMIN_SENDER_EMAIL = process.env.ADMIN_SENDER_EMAIL ?? "admin@lumin33.fr";
const ADMIN_SENDER_NAME = process.env.ADMIN_SENDER_NAME ?? "LUMIN33";

/**
 * Envoie un email transactionnel via /api/send-email
 * - par défaut: multi-boutique (noreply@{shopSlug}.fr)
 * - exception: shopSlug="dashboard" => force admin@lumin33.fr
 */
export async function sendTransactionalEmail({
  to,
  subject,
  html,
  senderEmail,
  senderName = "LUMIN33",
  shopSlug = "default",
}: {
  to: string;
  subject: string;
  html: string;
  senderEmail?: string;
  senderName?: string;
  shopSlug?: string;
}) {
  const normalizedShopSlug = (shopSlug || "default").trim().toLowerCase();
  const isDashboard = normalizedShopSlug === DASHBOARD_SHOP_SLUG;

  // ✅ Sender final (ne casse pas la logique existante)
  const finalSenderEmail = isDashboard
    ? ADMIN_SENDER_EMAIL
    : senderEmail || `noreply@${normalizedShopSlug}.fr`;

  const finalSenderName = isDashboard
    ? ADMIN_SENDER_NAME
    : senderName || "LUMIN33";

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    // ✅ on garde x-shop (important pour ta logique multi-boutique)
    "x-shop": normalizedShopSlug,
  };

  if (process.env.SEND_EMAIL_SECRET) headers["x-send-email-secret"] = process.env.SEND_EMAIL_SECRET;
  if (process.env.SEND_EMAIL_JWT_TOKEN) headers["Authorization"] = `Bearer ${process.env.SEND_EMAIL_JWT_TOKEN}`;

  const res = await fetch(`${SITE_URL}/api/send-email`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      to,
      subject,
      htmlContent: html,
      senderEmail: finalSenderEmail,
      senderName: finalSenderName,
    }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Erreur envoi email: ${txt || res.statusText}`);
  }
}

export async function resendConfirmationEmail(orderId: string) {
  const _sb = await getServerSupabaseClient();
  const supabase = _sb as unknown as SupabaseClient<Database>;

  type ShopLite = Pick<
    Database["public"]["Tables"]["shops"]["Row"],
    "name" | "slug" | "custom_domain" | "sender_email"
  >;

  type LeadWithShop = Database["public"]["Tables"]["checkout_leads"]["Row"] & {
    shop?: ShopLite | null;
    locale?: string | null;
  };

  const { data, error } = (await supabase
    .from("checkout_leads" as any)
    .select("*, shop:shops(name,slug,custom_domain,sender_email)")
    .eq("order_id", orderId)
    .maybeSingle()) as { data: LeadWithShop | null; error: any };

  if (error || !data) {
    throw new Error(`Lead introuvable pour la commande ${orderId}`);
  }

  const shop: ShopLite = data.shop ?? {
    name: "Votre boutique",
    slug: "default",
    custom_domain: "default.com",
    sender_email: null,
  };

  const htmlContent = generateOrderConfirmationEmail({
    firstName: data.first_name ?? "",
    orderId,
    shopName: shop.name,
    shopDomain: shop.custom_domain ?? "default.com",
    locale: data.locale ?? "fr",
  });

  // ✅ inchangé : email boutique
  const senderEmail = shop.sender_email ?? `noreply@${shop.slug}.fr`;
  const subject = `Merci pour votre commande chez ${shop.name}`;

  await sendTransactionalEmail({
    to: data.email,
    subject,
    html: htmlContent,
    senderEmail,
    senderName: shop.name,
    shopSlug: shop.slug,
  });

  return true;
}
