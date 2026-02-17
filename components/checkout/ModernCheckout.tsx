// components/checkout/ModernCheckout.tsx
'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatPrice } from '@/lib/formatPrice';
import StripeEmbeddedCheckout from '@/components/checkout/StripeEmbeddedCheckout';
import { fetchStripeClientSecret, type CreateEmbeddedSessionInput } from '@/app/actions/stripe';

// hook panier universel, tolérant à l’absence
let safeUseCart: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  safeUseCart = require('@/hooks/use-cart').useCart;
} catch { }

type CartLine = import('@/components/cart/CartDrawer').CartLine;

function computeSubtotal(items: CartLine[]) {
  const num = (v: unknown, d = 0) => {
    const n = typeof v === 'string' ? Number(v) : (v as number);
    return Number.isFinite(n) ? (n as number) : d;
  };
  return items.reduce((acc, it) => {
    const unit = it.pairs?.prices?.totalNow != null ? num(it.pairs.prices.totalNow) : num(it.price);
    return acc + unit * num(it.quantity, 1);
  }, 0);
}

export default function ModernCheckout({
  locale = 'fr',
  shopId,
  shopDomain,
  currency = 'EUR',
  className,
}: {
  locale?: string;
  shopId?: string | null;
  shopDomain?: string | null;
  currency?: 'EUR';
  className?: string;
}) {
  // --- Panier
  const cart = (() => {
    try { return safeUseCart?.(); } catch { return undefined; }
  })();
  const items: CartLine[] = cart?.items ?? [];
  const subtotal = useMemo(() => computeSubtotal(items), [items]);

  // --- Form state
  const [loading, setLoading] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [zip, setZip] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('FR');

  // Ids robustes
  const orderId = useMemo(() => `FM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, []);

  // ---- Soumission → lead + pending + stripe checkout
  const handlePay = async () => {
    if (!email || !firstName || !lastName || !address || !zip || !city || !country) {
      alert('Merci de compléter vos informations.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      console.log('📋 [ModernCheckout] Démarrage du paiement avec orderId:', orderId);

      // 1) Crée / met à jour le lead avec les produits
      console.log('1️⃣ Création du lead avec produits...');
      const leadRes = await fetch('/api/checkout/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderId,
          shop_id: shopId,
          email,
          first_name: firstName,
          last_name: lastName,
          phone,
          address, zip, city, country,
          total: subtotal,
          locale,
          products: items.map((it) => ({
            id: it.variantId || it.lineId,
            name: it.title,
            qty: it.quantity,
            price_cents: Math.round((it.pairs?.prices?.totalNow ? Number(it.pairs.prices.totalNow) : Number(it.price)) * 100),
            size: it.size ?? '',
            image_url: it.imageUrl ?? '',
          })),
        }),
      });
      if (!leadRes.ok) {
        throw new Error(`Lead API error: ${leadRes.status} ${leadRes.statusText}`);
      }
      console.log('✅ Lead créé avec produits');

      // 2) Pousse les lignes pending avec timeout et meilleure gestion d'erreurs
      console.log(`2️⃣ Création de ${items.length} ligne(s) de commande...`);
      const pendingPromises = items.map((it, idx) => {
        return fetch('/api/pending-order-item', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            order_id: orderId,
            product_name: it.title,
            size: it.size ?? '',
            quantity: it.quantity,
            image_url_snapshot: it.imageUrl ?? '',
            title_snapshot: it.title,
            product_id: it.variantId || it.lineId,
            category: undefined,
          }),
          signal: AbortSignal.timeout(10000), // 10 sec timeout
        }).then(res => {
          if (!res.ok) {
            console.error(`❌ Item ${idx + 1} failed: ${res.status} ${res.statusText}`);
            throw new Error(`PendingItem ${idx + 1} API error: ${res.status} ${res.statusText}`);
          }
          console.log(`✅ Item ${idx + 1} créé`);
          return res.json();
        });
      });

      try {
        await Promise.all(pendingPromises);
        console.log('✅ Lignes de commande créées');
      } catch (itemErr: any) {
        console.error('❌ Erreur création items:', itemErr);
        throw new Error(`Impossible de créer les lignes de commande: ${itemErr?.message || itemErr}`);
      }

      // 3) Récupère le client secret Stripe
      console.log('3️⃣ Récupération du client secret Stripe...');
      const input: CreateEmbeddedSessionInput = {
        locale: locale,
        priceId: null,
        orderId: orderId,
        currency: currency as 'eur',
        customerEmail: email,
        metadata: {
          order_id: orderId,
          email: email,
          source: 'modern_checkout',
          computed_total_cents: Math.round(subtotal * 100),
          shop_id: shopId || 'tm',
          shop_domain: shopDomain || (typeof window !== 'undefined' ? window.location.host : 'localhost:3001'),
          namespace: 'birkboston',
          shop_slug: 'freshmode',
        },
      };

      console.log('📤 fetchStripeClientSecret input:', input);
      console.log('═══════════════════════════════════════════════');
      const secret = await fetchStripeClientSecret(input);
      console.log('═══════════════════════════════════════════════');

      if (!secret) {
        console.error('❌ fetchStripeClientSecret returned falsy value:', secret);
        throw new Error('Impossible de récupérer le client secret Stripe (valeur null).');
      }
      console.log('✅ Client secret Stripe reçu, length:', secret.length);
      setClientSecret(secret);
    } catch (e: any) {
      const msg = String(e?.message || '');
      console.error('═══════════════════════════════════════════════');
      console.error('❌ ❌ ❌ CHECKOUT ERROR ❌ ❌ ❌');
      console.error('═══════════════════════════════════════════════');
      console.error('Message:', e?.message);
      console.error('Type:', e?.name);
      console.error('Code:', e?.code);
      console.error('Stack:', e?.stack?.split('\n').slice(0, 3).join('\n'));
      console.error('═══════════════════════════════════════════════');

      if (msg.includes('CREDIT_LIMIT_EXCEEDED')) {
        setError('Le paiement est bloqué : votre crédit ne couvre pas ce montant. Réduisez votre panier.');
      } else if (msg.includes('API error:')) {
        setError(`Erreur API: ${msg}. Vérifie la console pour plus de détails.`);
      } else {
        setError(`Erreur: ${msg || "Impossible d'initialiser le paiement. Réessaie plus tard."}`);
      }
    } finally {
      setLoading(false);
    }
  };

  // Si on a le clientSecret, afficher Stripe
  if (clientSecret) {
    return (
      <div className={cn('mx-auto w-full max-w-3xl p-4 sm:p-6', className)}>
        <StripeEmbeddedCheckout
          locale={locale}
          orderId={orderId}
          currency={currency}
          customerEmail={email}
          computedTotalCents={Math.round(subtotal * 100)}
        />
      </div>
    );
  }

  return (
    <div className={cn('mx-auto w-full max-w-3xl p-4 sm:p-6', className)}>
      <h1 className="text-2xl sm:text-3xl font-semibold">Finaliser la commande</h1>

      {/* Récap mini */}
      <div className="mt-4 rounded-xl border bg-white p-4">
        {items.length === 0 ? (
          <p className="text-sm text-gray-500">Votre panier est vide.</p>
        ) : (
          <div className="space-y-4">
            {items.map((it) => {
              const lineUnit = it.pairs?.prices?.totalNow != null ? Number(it.pairs.prices.totalNow) : Number(it.price);
              const qty = Number(it.quantity) || 1;
              const lineTotal = lineUnit * qty;
              const colorText = it.color ?? it.variantLabel ?? null;

              return (
                <div key={it.lineId} className="flex gap-4 border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                  <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                    {it.imageUrl ? (
                      <Image src={it.imageUrl} alt={it.title} fill className="object-cover" sizes="64px" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gray-100 text-xs text-gray-400">N/A</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900 truncate">{it.title}</h3>
                    <div className="mt-1 text-xs text-gray-500">
                      {colorText && <span>{colorText}</span>}
                      {it.size && <span>{colorText ? ' • ' : ''}Taille {it.size}</span>}
                    </div>
                    <div className="mt-1 text-xs text-gray-500">
                      Qté: {qty}
                    </div>
                  </div>
                  <div className="text-sm font-medium text-gray-900">
                    {formatPrice(lineTotal, currency)}
                  </div>
                </div>
              );
            })}

            <div className="flex items-center justify-between border-t border-gray-100 pt-4">
              <span className="text-sm text-gray-600">Sous-total</span>
              <span className="text-sm font-medium text-gray-900">{formatPrice(subtotal, currency)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Erreur */}
      {error && (
        <div className="mt-4 rounded-md border border-red-300 bg-red-50 p-4 text-red-900">
          <p className="font-semibold mb-1">Erreur</p>
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Formulaire */}
      <div className="mt-6 grid grid-cols-1 gap-6 rounded-xl border bg-white p-4 sm:p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Prénom</Label>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div>
            <Label>Nom</Label>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label>Email</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" />
          </div>
          <div>
            <Label>Téléphone (optionnel)</Label>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Adresse</Label>
          <Input value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label>Code postal</Label>
            <Input value={zip} onChange={(e) => setZip(e.target.value)} />
          </div>
          <div>
            <Label>Ville</Label>
            <Input value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div>
            <Label>Pays</Label>
            <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="FR" />
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <div className="text-lg">
            <span className="font-medium">Total</span>{' '}
            <span className="font-semibold">{formatPrice(subtotal, '€')}</span>
          </div>
          <Button
            className="w-full sm:w-auto"
            size="lg"
            onClick={handlePay}
            disabled={loading || items.length === 0}
          >
            {loading ? 'Redirection…' : 'Payer en toute sécurité'}
          </Button>
        </div>

        <p className="text-xs text-gray-500">
          Le paiement est sécurisé et s'effectue via Stripe. Aucune donnée de carte n'est saisie sur ce site.
        </p>
      </div>
    </div>
  );
}
