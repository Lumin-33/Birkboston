// app/(tm)/[locale]/freshmode/checkout/stripe/page.tsx
import StripeEmbeddedCheckout from "@/components/checkout/StripeEmbeddedCheckout";
import RestoreCartFromLead from "@/components/checkout/RestoreCartFromLead";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ price?: string; orderId?: string; currency?: string; email?: string; restore?: string }>;
};

export default async function Page(props: PageProps) {
  const { locale } = await props.params;
  const sp = await props.searchParams;

  const priceId = sp.price;
  const orderId = sp.orderId;
  const restore = sp.restore === '1' || sp.restore === 'true';
  const currency = (sp.currency || "eur").toLowerCase();
  const email = sp.email || undefined;

  return (
    <div className="min-h-screen w-full bg-[#0a0a0a] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-neutral-800 via-[#050505] to-[#000000] text-gray-100 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-1 gap-8">
        {/* Section Paiement */}
        <div className="relative border border-white/10 bg-black/40 backdrop-blur-xl rounded-2xl shadow-2xl p-6 sm:p-10">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />

          <div className="relative z-10">
            <h1 className="mb-2 text-2xl font-light tracking-wide text-center text-white/90">
              Finaliser votre commande
            </h1>
            <p className="mb-8 text-center text-sm text-neutral-400">
              Paiement sécurisé par Stripe
            </p>

            {restore && orderId && (
              <div className="mb-6 p-4 rounded-lg bg-orange-500/10 border border-orange-500/20 text-orange-200 text-sm flex items-center gap-3">
                <span className="text-xl">!</span>
                <RestoreCartFromLead orderId={orderId} locale={locale} />
              </div>
            )}

            {priceId ? (
              <StripeEmbeddedCheckout
                locale={locale}
                priceId={priceId}
                customerEmail={email || null}
              />
            ) : orderId ? (
              <StripeEmbeddedCheckout
                locale={locale}
                orderId={orderId}
                currency={currency}
                customerEmail={email || null}
              />
            ) : (
              <div className="text-center py-12 bg-neutral-900/50 rounded-lg border border-neutral-800">
                <p className="text-neutral-400">Paramètres de commande manquants.</p>
                <p className="text-xs text-neutral-600 mt-2 font-mono">CODE: MISSING_PARAMS</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
