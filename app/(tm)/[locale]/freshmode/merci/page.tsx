// app/(tm)/[locale]/freshmode/merci/page.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
export const dynamic = "force-dynamic";

import { getShopBySlug } from "@/lib/shops";
import { getRequestConfig } from "@/i18n/request";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";
import { notFound } from "next/navigation";
import TrackPurchase from "@/components/tracking/TrackPurchase";
import ClearCreditCookie from "@/components/checkout/ClearCreditCookie";
import { locales } from "@/i18n/config";
import BirkBostonThankYou from "./BirkBostonThankYou";
import { renderFreshmodeOrderConfirmationEmail } from "./bestShowroomEmailTemplate";
import NavigationBar from "@/components/ui/NavigationBar";
import GlobalFooter from "@/components/templates/BirkBoston/layout/GlobalFooter";
import GlobalHeader from "@/components/templates/BirkBoston/layout/GlobalHeader";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

const TABLE_NAME = "checkout_leads";

interface CheckoutLead {
  id: string | number;
  order_id?: string;
  lead_human_order_id?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  products?: string | any[];
  address?: string;
  city?: string;
  zip?: string;
  country?: string;
  confirmation_sent_at?: string | null;
  phone?: string;
  amount?: number;
  order_total_euros?: number;
  created_at?: string;
  lead_created_at?: string;
  order_created_at?: string;
}

interface CheckoutLeadUpdate {
  confirmation_sent_at?: string | null;
}

interface RpcFullOrder extends CheckoutLead {
  order_items?: any[];
}

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ order?: string }>;
};

function serviceSupabase() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export default async function ThankYouPage({ params, searchParams }: PageProps) {
  const { order: orderId } = await searchParams;
  const { locale } = await params;

  if (!orderId) return notFound();

  // i18n
  await getRequestConfig({ locale });

  const shop = await getShopBySlug("freshmode");
  if (!shop) return notFound();

  const supabase = serviceSupabase();

  // Récupération des données de commande - RPC get_full_order
  let fullOrder: any = null;
  console.log("[MERCI] 🔍 Cherche commande avec orderId:", orderId);

  try {
    const rpcRes = await supabase.rpc("get_full_order", { p_human_order_id: orderId } as any);
    const data = rpcRes.data as unknown as any[] | null;
    console.log("[MERCI] RPC get_full_order résultat:", { hasData: !!data, length: Array.isArray(data) ? data.length : 'N/A' });
    if (Array.isArray(data) && data.length > 0) {
      fullOrder = data[0];
      console.log("[MERCI] ✅ RPC trouvé");
    }
  } catch (rpcErr) {
    console.warn("[MERCI] ⚠️ RPC échoué:", rpcErr);
  }

  // 2) Fallback 1: lead par order_id
  if (!fullOrder) {
    console.log("[MERCI] 🔄 Fallback 1: order_id");
    const { data: lead, error } = await supabase
      .from(TABLE_NAME as any)
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();
    if (error) console.warn("[MERCI] Fallback 1 erreur:", error);
    if (lead) {
      fullOrder = lead as CheckoutLead;
      console.log("[MERCI] ✅ Fallback 1 trouvé");
    }
  }

  // 3) Fallback 2: lead par lead_human_order_id
  if (!fullOrder) {
    console.log("[MERCI] 🔄 Fallback 2: lead_human_order_id");
    const { data: lead, error } = await supabase
      .from(TABLE_NAME as any)
      .select("*")
      .eq("lead_human_order_id", orderId)
      .maybeSingle();
    if (error) console.warn("[MERCI] Fallback 2 erreur:", error);
    if (lead) {
      fullOrder = lead as CheckoutLead;
      console.log("[MERCI] ✅ Fallback 2 trouvé");
    }
  }

  // ---- État transitoire : paiement validé mais agrégation pas encore faite
  if (!fullOrder) {
    console.error("[MERCI] ❌ Aucune commande trouvée pour:", orderId);
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <GlobalHeader shop={shop as any} locale={locale} />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center py-20 mt-20">
          <ClearCreditCookie />
          <div className="text-6xl mb-4">✓</div>
          <h1 className="text-3xl font-bold text-gray-900">Paiement reçu</h1>
          <p className="text-gray-700 max-w-md leading-6 mt-2">
            Votre paiement a bien été reçu. Un e-mail de confirmation vient d'être envoyé.
            Pensez à vérifier le dossier <span className="font-semibold">« Indésirables/Spam »</span>.
          </p>
          <p className="text-gray-500 text-sm mt-4">Commande #{orderId}</p>
          <div className="mt-8 flex gap-4">
            <a href={`/${locale}/freshmode`} className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
              Retour à l'accueil
            </a>
          </div>
        </div>
        <GlobalFooter />
      </div>
    );
  }

  /* ------------------ 3) Envoi d’email de confirmation via API centrale ------------------ */
  try {
    const foAny = fullOrder as Partial<CheckoutLead> & Partial<RpcFullOrder>;
    const orderIdLocal = String(foAny?.lead_human_order_id || foAny?.order_id || "").trim();

    if (orderIdLocal) {
      const supa = serviceSupabase();

      // On relit le lead pour récupérer les infos d'email
      const { data } = await supa
        .from(TABLE_NAME as any)
        .select("id,email,confirmation_sent_at,first_name,last_name,products,lead_human_order_id,order_id")
        .or(`order_id.eq.${orderIdLocal},lead_human_order_id.eq.${orderIdLocal}`)
        .maybeSingle();

      const leadRow = (data ?? null) as Partial<CheckoutLead> | null;
      if (!leadRow?.email) {
        console.log("ℹ️ [MERCI] No email found");
        return;
      }

      if (leadRow.confirmation_sent_at) {
        console.log("ℹ️ [MERCI] Email déjà confirmé, pas de renvoi.");
      } else {
        // Prépare contenu email
        const merged = { ...(foAny || {}), ...(leadRow || {}) };

        const publicUrl =
          process.env.NEXT_PUBLIC_SITE_URL ||
          process.env.NEXT_PUBLIC_LUMIN_URL ||
          "http://localhost:3001";

        // 🔧 Normalisation de l’URL API centrale (évite le SSL wrong version number)
        const rawCentral = (process.env.GOARENAPASS_API_URL || "http://localhost:3000").replace(/\/+$/, "");
        let centralApiUrl = rawCentral;
        try {
          const u = new URL(rawCentral);
          const isLocalhost = u.hostname === "localhost" || u.hostname === "127.0.0.1";
          const isHttps = u.protocol === "https:";
          if (isLocalhost && isHttps) {
            centralApiUrl = `http://${u.host}`;
          }
        } catch {
          centralApiUrl = "http://localhost:3000";
        }

        const products =
          typeof merged.products === "string"
            ? JSON.parse(merged.products)
            : Array.isArray(merged.products)
              ? merged.products
              : [];

        const firstProduct = products.find((p: any) => (p?.id ?? "") !== "insurance") || {};
        const artist = firstProduct.artist || (firstProduct.name || "").split(" — ")[0] || "";
        const dateText = firstProduct.session_label || firstProduct.date_formatted || "";
        const venue = firstProduct.venue || firstProduct.venueName || firstProduct.city || "";

        const lines = (products || [])
          .filter((p: any) => (p?.id ?? "") !== "insurance")
          .map((p: any) => ({
            label: p.name || "Article",
            unitPrice:
              typeof p.price_cents === "number"
                ? p.price_cents / 100
                : p.unit_price || p.price || 0,
            qty: p.qty || p.quantity || 1,
            size: p.size || undefined,
            color: p.color || undefined,
            image_url: p.image_url || p.image_url_snapshot || undefined,
          }));

        const totalAmount = lines.reduce(
          (sum: number, l: { unitPrice: number; qty: number }) => sum + l.unitPrice * l.qty,
          0
        );

        const displayOrderId = merged.lead_human_order_id || merged.order_id || orderIdLocal;

        // 🎨 Utiliser le template Freshmode pour les accessoires de mode
        const html = renderFreshmodeOrderConfirmationEmail({
          orderId: displayOrderId,
          customerName: `${merged.first_name ?? ""} ${merged.last_name ?? ""}`.trim() || "Client",
          toEmail: String(leadRow.email),
          products: lines,
          totalAmount,
          shopName: "Freshmode",
          shopDomain: "freshmode-paris.com",
          shopLogo: "https://freshmode-paris.com/logo.svg",
          publicUrl,
          locale,
          address: merged.address,
          city: merged.city,
          zip: merged.zip,
          country: merged.country,
        });

        // 🔥 Envoi via API locale (Shop)
        const sendUrl = `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/send-email`;
        console.log("[MERCI] Envoi email via API locale:", sendUrl);

        const headers: Record<string, string> = {
          "Content-Type": "application/json",
          // Pour l'API locale, on utilise souvent une clé secrète ou on laisse ouvert si c'est interne (mais sécurisé par clé)
          // Ici on garde les headers existants car le endpoint attend probablement x-api-key ou similar
          "x-api-key": process.env.GOARENAPASS_API_KEY || "",
          // "x-origin-shop": ... peut ne pas être nécessaire en local, mais ça ne fait pas de mal
        };

        const subjectId = displayOrderId;
        const res = await fetch(sendUrl, {
          method: "POST",
          headers,
          body: JSON.stringify({
            to: String(leadRow.email),
            subject: `Confirmation de votre commande #${subjectId}`,
            htmlContent: html,
            sender: {
              email: process.env.BREVO_SENDER_EMAIL || "services@acces-concert.fr",
              name: process.env.BREVO_SENDER_NAME || "AccesConcert",
            },
          }),
          cache: "no-store",
        });

        if (res.ok) {
          console.log("✅ [MERCI] Email de confirmation envoyé via l’API centrale");
          if (leadRow.id) {
            const payload: CheckoutLeadUpdate = { confirmation_sent_at: new Date().toISOString() };
            await (supa.from(TABLE_NAME) as any).update(payload).eq("id", leadRow.id as string | number);
          }
        } else {
          console.warn("⚠️ [MERCI] /api/send-email via API centrale a échoué:", res.status);
          if (leadRow.id) {
            const rollback: CheckoutLeadUpdate = { confirmation_sent_at: null };
            await (supa.from(TABLE_NAME) as any).update(rollback).eq("id", leadRow.id as string | number);
          }
        }
      }
    }
  } catch (e) {
    console.error("❌ [MERCI] Erreur d'envoi email:", e);
  }

  // Normalisation (RPC vs lead)
  const fo: any = fullOrder;

  // Date de commande
  let orderDate = "—";
  const created = fo.lead_created_at || fo.created_at || fo.order_created_at;
  if (created) {
    const d = dayjs(created).tz("Europe/Paris");
    orderDate = d.isValid() ? d.format("D MMMM YYYY à HH:mm") : "—";
  }

  // Items
  let orderItems: any[] = [];
  if (Array.isArray(fo.order_items) && fo.order_items.length) {
    orderItems = fo.order_items;
  } else if (fo.products) {
    try {
      orderItems = typeof fo.products === "string" ? JSON.parse(fo.products) : fo.products;
    } catch {
      orderItems = [];
    }
  }

  const paidAmount =
    typeof fo.order_total_euros === "number"
      ? fo.order_total_euros
      : typeof fo.amount === "number"
        ? fo.amount
        : orderItems.reduce(
          (sum: number, p: any) =>
            sum + Number(p.price ?? p.unit_price ?? 0) * Number(p.quantity ?? p.qty ?? 1),
          0
        );

  const pixelProducts = orderItems.map((item: any) => ({
    id: item.product_id ?? item.id,
    name: item.name ?? item.title_snapshot,
    quantity: item.quantity ?? item.qty ?? 1,
    item_price:
      typeof item.price === "number"
        ? item.price
        : typeof item.unit_price === "number"
          ? item.unit_price
          : undefined,
  }));

  // 🎨 Formater les produits pour le composant BirkBoston
  const formattedProducts = orderItems.map((item: any) => ({
    label: item.name || item.title_snapshot || "Article",
    unitPrice:
      typeof item.price_cents === "number"
        ? item.price_cents / 100
        : typeof item.price === "number"
          ? item.price
          : typeof item.unit_price === "number"
            ? item.unit_price
            : 0,
    qty: item.quantity ?? item.qty ?? 1,
    size: item.size || undefined,
    color: item.color || undefined,
    image_url: item.image_url || item.image_url_snapshot || undefined,
  }));

  return (
    <>
      <ClearCreditCookie />

      {/* 🎨 Composant de confirmation élégant BirkBoston pour les accessoires de mode */}
      <BirkBostonThankYou
        locale={locale}
        orderId={String(fo.lead_human_order_id || fo.order_id || orderId)}
        customerName={`${fo.first_name || ""} ${fo.last_name || ""}`.trim() || "Client"}
        customerEmail={fo.email}
        orderDate={orderDate}
        paidAmount={Number(paidAmount)}
        products={formattedProducts}
        address={fo.address}
        city={fo.city}
        zip={fo.zip}
        country={fo.country}
        shop="freshmode"
      />

      {/* 📊 Tracking pixel pour les conversions */}
      {Number(paidAmount) > 0 && (
        <TrackPurchase
          orderId={String(orderId)}
          amount={Number(paidAmount)}
          currency="EUR"
          items={pixelProducts}
          email={fo.email}
          phone={fo.phone}
          zip={fo.zip}
          city={fo.city}
          country={fo.country}
          shopSlug="freshmode"
          templateSlug="birkboston"
        />
      )}
    </>
  );
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}
