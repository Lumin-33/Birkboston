// app/(tm)/[locale]/freshmode/checkout/stripe/return/page.tsx
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { stripe } from "@/lib/stripe";
import { getTranslations } from "next-intl/server";
import ReturnClient from "./client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ session_id?: string; order?: string; test_event_code?: string }>;
};

export default async function ReturnPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const { session_id, test_event_code, order } = await searchParams;

  if (order) {
    const nextStep = `/${locale}/freshmode/merci?order=${order}${test_event_code ? `&test_event_code=${test_event_code}` : ''}`;
    console.log("[Stripe Return] ⏭️ Order ID present in params, redirecting to:", nextStep);
    redirect(nextStep);
  }
  const t = await getTranslations({ locale, namespace: "tm.checkout.return" });

  console.log("[Stripe Return] ═══════════════════════════════════════");
  console.log("[Stripe Return] ✅ Page accessed with session_id:", session_id);

  // ⚠️ Détecte si on a été redirigé depuis goarenapass.fr
  const { headers } = await import("next/headers");
  const h = await headers();
  const currentHost = h.get("host") || h.get("x-forwarded-host") || "localhost:3000";
  const currentProto = h.get("x-forwarded-proto") || "http";

  console.log("[Stripe Return] 🔍 Current host detected:", currentHost);
  console.log("[Stripe Return] 🔍 Current proto detected:", currentProto);

  // 🚨 FORCE REDIRECT côté serveur si on détecte goarenapass.fr
  if (currentHost.includes("goarenapass.fr") || currentHost.includes("www.goarenapass.fr")) {
    console.log("[Stripe Return] 🔴 DETECTED goarenapass.fr on server - FORCE REDIRECT");

    const correctUrl = `http://localhost:3000/${locale}/freshmode/checkout/stripe/return?session_id=${session_id}${test_event_code ? `&test_event_code=${test_event_code}` : ''}`;
    console.log("[Stripe Return] ➡️ Server redirect to:", correctUrl);
    console.log("[Stripe Return] ═══════════════════════════════════════");

    redirect(correctUrl);
  }

  // Si on est sur goarenapass.fr mais pas encore redirigé, affiche le composant client qui redirigera
  if (currentHost.includes("goarenapass.fr") && session_id) {
    console.log("[Stripe Return] 🔴 DETECTED goarenapass.fr - Rendering ReturnClient for client-side redirect");
    console.log("[Stripe Return] ═══════════════════════════════════════");
    return <ReturnClient locale={locale} />;
  }

  // Purge des cookies de crédit dès l'arrivée sur la page de retour
  try {
    const jar = await cookies();
    jar.set("tm_credit_amount_cents", "", { maxAge: 0, path: "/" });
    jar.set("tm_credit_info", "", { maxAge: 0, path: "/" });
    jar.set("tm_credit_token", "", { maxAge: 0, path: "/" });
  } catch {
    // ignore
  }

  if (!session_id) {
    console.log("[Stripe Return] No session_id, redirecting to checkout");
    redirect(`/${locale}/freshmode/checkout/stripe`);
  }

  let session: Awaited<ReturnType<typeof stripe.checkout.sessions.retrieve>> | null = null;

  try {
    session = await stripe.checkout.sessions.retrieve(session_id!, {
      expand: ["line_items", "payment_intent"],
    });
    console.log("[Stripe Return] ✅ Session retrieved successfully");
  } catch (err: any) {
    console.error("[Stripe Return] ❌ Error retrieving session:", err?.message);

    // ⚠️ Si la session n'existe pas localement, c'est peut-être que l'API centrale l'a créée
    // On redirige directement vers /merci en utilisant le session_id comme fallback
    if (err?.code === 'resource_missing' || err?.statusCode === 404) {
      console.warn("[Stripe Return] ⚠️ Session not found locally (API centrale created it), using session_id as order");
      const usp = new URLSearchParams();
      usp.set("order", session_id);
      if (test_event_code) usp.set("test_event_code", test_event_code);
      redirect(`/${locale}/freshmode/merci?${usp.toString()}`);
    }
    // Session illisible : page d'info propre + lien retour paiement
    return (
      <main className="container mx-auto max-w-3xl p-6">
        <h1 className="mb-2 text-xl font-semibold">{t("incompleteTitle")}</h1>
        <p className="text-sm text-gray-600">{t("cannotRetrieve")}</p>
        <a
          className="mt-4 inline-block underline"
          href={`/${locale}/freshmode/checkout/stripe`}
        >
          {t("backToPayment")}
        </a>
      </main>
    );
  }

  // Cas "open" → on renvoie au checkout
  if (session.status === "open") {
    console.log("[Stripe Return] Session still open, redirecting to checkout");
    redirect(`/${locale}/freshmode/checkout/stripe`);
  }

  // On construit une "meilleure" référence de commande pour la page /merci :
  // 1) metadata.order_id (humain, ex: tm-...),
  // 2) client_reference_id (si tu l’utilises),
  // 3) session.id (fallback).
  const humanOrderId =
    (session.metadata?.order_id as string | undefined) ||
    (session.client_reference_id as string | undefined) ||
    session.id;

  // On propage aussi test_event_code pour que la page /merci l'utilise côté Pixel/CAPI
  const usp = new URLSearchParams();
  usp.set("order", humanOrderId);
  if (test_event_code) usp.set("test_event_code", test_event_code);

  // "complete" = paiement ok → on file sur la page merci avec l'ID humain si possible
  if (session.status === "complete" || session.payment_status === "paid") {
    console.log("[Stripe Return] ✅ Payment complete, redirecting to thank you page");
    redirect(`/${locale}/freshmode/merci?${usp.toString()}`);
  }

  // Statuts résiduels : on affiche une page propre
  return (
    <main className="container mx-auto max-w-3xl p-6">
      <h1 className="mb-2 text-xl font-semibold">{t("incompleteTitle")}</h1>
      <p className="text-sm text-gray-600">
        {t("statusLabel")} {session.status}
      </p>
      <a
        className="mt-4 inline-block underline"
        href={`/${locale}/freshmode/checkout/stripe`}
      >
        {t("backToPayment")}
      </a>
    </main>
  );
}
