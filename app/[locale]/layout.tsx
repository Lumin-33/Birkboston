/* eslint-disable @typescript-eslint/no-explicit-any */
// app/[locale]/layout.tsx
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

import { Providers } from "@/components/providers";
import { CheckoutProvider } from "@/components/checkout/checkout-provider";
import Footer from "@/components/layout/footer";
import { MobileNavbar } from "@/components/layout/mobile-navbar";
import { PaymentProvider } from "@/components/providers/payment-provider";
import { CartFloatingButton } from "@/components/cart/CartFloatingButton";
import { ShopProvider } from "@/components/providers/shop-provider";
import { headers } from "next/headers";
import FacebookInit from "@/components/tracking/FacebookInit";
import TikTokInit from "@/components/tracking/TikTokInit";
import type { TrackingNamespace } from "@/lib/tracking/namespaces";
import { getShopByDomain } from "@/lib/shops";
import { createClient } from "@supabase/supabase-js";
import type { Database, Shop, CheckoutLead } from "@/types/supabase.types";
import { TrackingProvider } from "@/lib/tracking/tracking-provider";
import { SupabaseProvider } from "@/components/providers/SupabaseProvider";
import { inter, montserrat } from "@/lib/fonts";
import { routing } from "@/i18n/routing";
import { setRequestLocale } from "next-intl/server";



/* ───────────────── helpers ───────────────── */

function extractOrderId(pathname: string, search: string) {
  let orderId: string | null = null;
  const m1 = search.match(/[?&]order=([A-Za-z0-9\-]+)/);
  if (m1) orderId = m1[1];
  if (!orderId) {
    const m2 = pathname.match(/[?&]order=([A-Za-z0-9\-]+)/);
    if (m2) orderId = m2[1];
  }
  return orderId;
}

function isSolenaHost(host?: string | null) {
  return (host || "").toLowerCase().includes("solena-paris.com");
}

function isFullTemplate(shop: Shop | null, host?: string | null): boolean {
  const tpl = (shop?.theme_config?.template || shop?.template || "").toLowerCase();
  const slug = (shop?.slug || "").toLowerCase();

  return (
    tpl === "birkboston" ||
    tpl === "solena" ||
    tpl === "ticketmaster" ||
    slug === "solena" ||
    slug === "acces-concert" ||
    isSolenaHost(host)
  );
}

function resolveFbNamespace(shop: any | null, host?: string | null): TrackingNamespace | null {
  const tpl = (shop?.theme_config?.template || shop?.template || "").toLowerCase();
  const slug = (shop?.slug || "").toLowerCase();

  const MAP: Record<string, TrackingNamespace> = {
    birkboston: "solena-birkboston",
    solena: "solena-birkboston",
    ticketmaster: "template-ticketmaster",
  };

  if (MAP[tpl]) return MAP[tpl];
  if (slug === "acces-concert") return "template-ticketmaster";
  if (isSolenaHost(host)) return "solena-birkboston";

  return null;
}

/** ✅ mapping statique pour que Next inclue bien les JSON dans le bundle */
const MESSAGE_LOADERS: Record<string, () => Promise<{ default: Record<string, any> }>> = {
  fr: () => import("@/messages/fr.json"),
  en: () => import("@/messages/en.json"),
  // Si tu veux activer d'autres langues présentes dans /messages :
  // de: () => import("@/messages/de.json"),
  // es: () => import("@/messages/es.json"),
  // it: () => import("@/messages/it.json"),
};

async function loadMessages(locale: string): Promise<Record<string, any>> {
  const loader = MESSAGE_LOADERS[locale] || MESSAGE_LOADERS["fr"];
  try {
    const mod = await loader();
    return mod.default || {};
  } catch (e) {
    console.warn(`[i18n] messages introuvables pour "${locale}", fallback fr.`, e);
    const fallback = await MESSAGE_LOADERS["fr"]();
    return fallback.default || {};
  }
}

/* ───────────────── layout ───────────────── */

type LocaleLayoutProps = {
  children: React.ReactNode;
  params: { locale: string };
};

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = params;
  await setLocaleIfAvailable(locale);

  const hdrs = await headers();
  const pathname = hdrs.get("x-pathname") || "";
  const host = hdrs.get("host") || "";
  const search = hdrs.get("referer") || "";

  const isAuthPage =
    pathname.includes("/login") ||
    pathname.includes("/register") ||
    pathname.includes("/reset-password");
  const isDashboard = pathname.includes("/dashboard");

  const SUPPORTED_LOCALES = ["fr", "en"] as const;
  const localeToUse = (SUPPORTED_LOCALES.includes(locale as any) ? locale : "fr") as
    (typeof SUPPORTED_LOCALES)[number];

  // ⬇️ Remplace l'import dynamique fragile
  const messages = await loadMessages(localeToUse);

  const shop = !isDashboard ? await getShopByDomain(host) : null;
  const forceTMChrome = !isDashboard && !shop && pathname.includes("/merci");

  // Redirection cross-domain /merci
  if (!isDashboard && !shop && pathname.includes("/merci")) {
    const orderId = extractOrderId(pathname, search);
    if (host.includes("api.lumin33.fr") && orderId) {
      const supabase = createClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      );

      type LeadDomains = Pick<CheckoutLead, "custom_domain" | "shop_domain">;

      const { data } = await supabase
        .from("checkout_leads")
        .select("custom_domain,shop_domain")
        .eq("order_id", orderId)
        .maybeSingle();

      const lead = data as LeadDomains | null;
      const targetDomain = lead?.custom_domain || lead?.shop_domain;

      if (targetDomain) {
        return (
          <html className={`${inter.variable} ${montserrat.variable}`} lang={localeToUse}>
            <head>
              <meta
                httpEquiv="refresh"
                content={`0; url=https://${targetDomain}/${localeToUse}/merci?order=${orderId}`}
              />
              <title>Redirection...</title>
            </head>
            <body className="font-sans antialiased">
              <main className="flex min-h-screen items-center justify-center flex-col">
                <h1 className="text-2xl font-brand mb-6">Redirection vers la boutique...</h1>
                <p>
                  Vous allez être redirigé automatiquement.
                  <br />
                  Si rien ne se passe,{" "}
                  <a
                    href={`https://${targetDomain}/${localeToUse}/merci?order=${orderId}`}
                    className="underline"
                  >
                    cliquez ici
                  </a>{" "}
                  si rien ne se passe.
                </p>
              </main>
            </body>
          </html>
        );
      }
    }
  }

  const hideGlobalChrome = !isDashboard && isFullTemplate(shop, host);
  let fbNamespace = !isDashboard ? resolveFbNamespace(shop, host) : null;
  if (forceTMChrome) fbNamespace = "template-ticketmaster";

  return (
    <div className={`${inter.variable} ${montserrat.variable} font-sans antialiased`}>
      {fbNamespace && <FacebookInit namespace={fbNamespace} sendPageView />}
      <TikTokInit pixelId={(shop?.settings as any)?.tiktokPixelId} />

      <SupabaseProvider>
        <TrackingProvider>
          <Providers locale={localeToUse} messages={messages} timeZone="Europe/Paris">
            <PaymentProvider>
              <ShopProvider>
                <CheckoutProvider shopId={shop?.id}>
                  {forceTMChrome ? (
                    <div className="flex flex-col min-h-screen overflow-x-hidden w-full max-w-screen">
                      <main className="flex-1 pt-0">{children}</main>
                    </div>
                  ) : (
                    <div className="flex flex-col min-h-screen overflow-x-hidden w-full max-w-screen">
                      {!isAuthPage && !isDashboard && !hideGlobalChrome && <MobileNavbar />}
                      <main className="flex-1 pt-0">{children}</main>
                      {!isAuthPage && !isDashboard && !hideGlobalChrome && (
                        <>
                          <CartFloatingButton locale={localeToUse} />
                          <Footer />
                        </>
                      )}
                    </div>
                  )}
                </CheckoutProvider>
              </ShopProvider>
            </PaymentProvider>
          </Providers>
        </TrackingProvider>
      </SupabaseProvider>
    </div>
  );
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

async function setLocaleIfAvailable(locale: string) {
  try {
    setRequestLocale(locale);
  } catch {
    // noop
  }
}
