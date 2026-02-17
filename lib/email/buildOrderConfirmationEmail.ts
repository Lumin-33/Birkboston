/* eslint-disable @typescript-eslint/no-explicit-any */
import { renderOrderConfirmationETicketEmail } from "@/lib/email/templates/tm/OrderConfirmationETicket";
import dayjs from "dayjs";
import "dayjs/locale/fr";
import { makeOrderKey } from "@/lib/order-link";

dayjs.locale("fr");

export async function buildOrderConfirmationEmail(fullOrder: any, publicUrl: string) {
  const productsRaw =
    typeof fullOrder.products === "string"
      ? JSON.parse(fullOrder.products)
      : Array.isArray(fullOrder.products)
        ? fullOrder.products
        : [];

  const products = productsRaw ?? [];

  // ✅ Assurance
  const hasInsurance = products.some((p: any) => p?.id === "insurance");

  // 🎟️ 1er billet pour infos générales
  const mainTicket = products.find((p: any) => p?.id !== "insurance");

  const eventDate =
    mainTicket?.session_label?.trim() || "Date à confirmer";

  // 🧾 Lignes (sans l’assurance)
  const lines = products
    .filter((p: any) => p?.id !== "insurance")
    .map((p: any) => ({
      eventName: p.artist || mainTicket?.artist || "Événement",
      date: p.session_label || eventDate,
      venue: p.venue || mainTicket?.venue || "",
      section: p.section || undefined,
      row: p.row || undefined,
      seat: p.seat || undefined,
      ticketType: p.name,
      holderName: fullOrder.first_name
        ? `${fullOrder.first_name} ${fullOrder.last_name ?? ""}`.trim()
        : undefined,
      qrUrl: p.qr_url || undefined,
      qty: p.qty || 1,
      price: (p.price_cents || 0) / 100,
    }));

  // 💶 Total
  const totalAmount =
    fullOrder.total_amount_eur != null
      ? Number(fullOrder.total_amount_eur)
      : lines.reduce(
        (sum: number, p: { price: any; qty: any; }) => sum + (Number(p.price) || 0) * (Number(p.qty) || 1),
        0
      );

  // 🔐 Lien signé vers /fr/freshmode/billing
  const email = String(fullOrder.email || "").trim().toLowerCase();
  const orderId = String(fullOrder.order_id);
  const key = makeOrderKey(orderId, email);

  const shopSlug = process.env.NEXT_PUBLIC_TM_SHOP_SLUG || "acces-concert";
  const locale = fullOrder.locale || "fr";
  const accountUrl = `${publicUrl}/${locale}/${shopSlug}/billing?order=${encodeURIComponent(
    orderId
  )}&key=${encodeURIComponent(key)}`;

  return renderOrderConfirmationETicketEmail({
    publicUrl,
    orderId,
    accountUrl,                 // ✅ CTA "Suivre ma commande"
    downloadUrl: accountUrl,    // ✅ même page (affichera les PDFs si prêts)
    supportUrl: `${publicUrl}/fr/faq`,
    customerName:
      `${fullOrder.first_name ?? ""} ${fullOrder.last_name ?? ""}`.trim() ||
      "Client",
    customerEmail: email || undefined,
    totalAmount,
    lines,
    previewText: `Vos e-tickets seront envoyés automatiquement J-2 à ${email}`,
    trackingPixelUrl: undefined,

    // ✅ Assurance (badge + ligne dédiée dans le template)
    hasInsurance,
    insuranceLabel: "Assurance annulation billetterie",
    insuranceProvider: "Allianz",
  });
}
