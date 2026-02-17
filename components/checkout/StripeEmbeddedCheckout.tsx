//components/checkout/StripeEmbeddedCheckout.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { fetchStripeClientSecret, type CreateEmbeddedSessionInput } from '@/app/actions/stripe';

export default function StripeEmbeddedCheckout(props: any) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
  const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);

  useEffect(() => {
    (async () => {
      // 🔍 On récupère le domaine d’origine (utile pour metadata)
      const shopDomain =
        typeof window !== 'undefined'
          ? window.location.host.replace(/^https?:\/\//, '')
          : process.env.NEXT_PUBLIC_SITE_URL?.replace(/^https?:\/\//, '') || 'localhost:3001';

      const input: CreateEmbeddedSessionInput = {
        locale: props.locale,
        priceId: props.priceId ?? null,
        orderId: props.orderId ?? null,
        currency: props.currency ?? 'eur',
        customerEmail: props.customerEmail ?? null,
        metadata: {
          order_id: props.orderId ?? null,
          email: props.customerEmail ?? null,
          source: 'embedded_checkout',
          computed_total_cents: props.computedTotalCents ?? undefined,
          shop_id: 'tm', // ⚙️ ou un ID dynamique si tu en as un
          shop_domain: shopDomain,
          namespace: 'birkboston',
          shop_slug: 'freshmode',
        },
      };

      // 🧠 Log complet pour debug
      console.log('[StripeEmbeddedCheckout] → fetchStripeClientSecret input:', input);

      try {
        const secret = await fetchStripeClientSecret(input);
        console.log('[StripeEmbeddedCheckout] ✅ Client secret reçu:', secret ? 'ok' : 'null');
        setClientSecret(secret);
        try {
          sessionStorage.removeItem('tm_stripe_metadata');
        } catch { }
      } catch (e: any) {
        const msg = String(e?.message || '');
        console.error('❌ Stripe init failed:', e);

        if (msg.includes('CREDIT_LIMIT_EXCEEDED')) {
          setError('Le paiement est bloqué : votre crédit ne couvre pas ce montant. Réduisez votre panier.');
          return;
        }
        setError("Impossible d'initialiser le paiement (Stripe).");
      }
    })();
  }, [props]);

  if (!publishableKey) return <p className="text-red-600">NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY manquante.</p>;
  if (!stripePromise) return <p>Chargement de Stripe…</p>;
  if (error) {
    return (
      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900">
        <p className="font-semibold mb-1">Paiement indisponible</p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }
  if (!clientSecret) return <p>Initialisation du paiement sécurisé…</p>;

  return (
    <div id="checkout" className="min-h-[540px]">
      <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret }}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}
