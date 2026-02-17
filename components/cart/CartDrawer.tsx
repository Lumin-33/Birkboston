//components/cart/CartDrawer.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { gsap } from 'gsap';
import Image from 'next/image';
import Link from 'next/link';
import { CheckCircle2, Package, Truck, ShoppingCart, Trash2, Minus, Plus } from 'lucide-react';
import { formatPrice } from '@/lib/formatPrice';
import { useIsMobile } from '@/hooks/use-is-mobile';
import PaymentMethodsSolena from '../templates/BirkBoston/section/PaymentMethodsSolena';

export type CartLine = {
  [x: string]: any;
  lineId: string;
  title: string;
  price: number; // prix unitaire affiché si pas de bundle
  oldPrice?: number | null;
  imageUrl?: string | null;
  variantId?: string | null;
  variantLabel?: string | null;
  /** Couleur choisie : pour 1 paire = label unique ; pour bundle = "Couleur#1|Couleur#2" */
  color?: string | null;
  size?: string | number | null;
  bundleId?: string | null;
  quantity: number;
  pairs?: {
    p1?: { variantId?: string | null; size?: string | null; color?: string | null };
    p2?: { variantId?: string | null; size?: string | null; color?: string | null };
    prices?: { unitPrice: number; secondPrice: number | null; totalNow: number };
  } | null;
};

type DeliveryStep = { label: string; date: Date | string; icon?: 'cart' | 'package' | 'truck' | 'check' };

export type CartDrawerProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;

  // data
  items: CartLine[];
  subtotal?: number | null;     // peut être omis: on recalcule depuis items
  discount?: number | null;     // montant négatif (ex: -5)
  currency?: string;            // default "€"

  // actions
  onInc: (lineId: string) => void;
  onDec: (lineId: string) => void;
  onRemove: (lineId: string) => void;
  onApplyPromo?: (code: string) => Promise<number | null>; // retourne montant négatif ou null
  onCheckout?: () => void;

  // ui config
  locale?: string;              // default 'fr'
  shopName?: string;
  freeShippingThreshold?: number | null; // ex 80
  showPaymentBadges?: boolean;
  ctaLabel?: string;
  allowPromo?: boolean;
  deliverySteps?: DeliveryStep[];
};

function iconFor(step?: DeliveryStep['icon']) {
  switch (step) {
    case 'package': return Package;
    case 'truck': return Truck;
    case 'check': return CheckCircle2;
    default: return ShoppingCart;
  }
}

// --- helpers robustes
const num = (v: unknown, d = 0) => {
  const n = typeof v === 'string' ? Number(v) : (v as number);
  return Number.isFinite(n) ? (n as number) : d;
};
function isValidLocaleTag(l?: string | null) {
  if (!l) return false;
  try {
    return Intl.DateTimeFormat.supportedLocalesOf([l]).length > 0;
  } catch {
    return false;
  }
}

export default function CartDrawer({
  open,
  onOpenChange,
  items,
  subtotal = null,
  discount = 0,
  currency = '€',
  onInc,
  onDec,
  onRemove,
  onApplyPromo,
  onCheckout,
  locale = 'fr',
  shopName,
  freeShippingThreshold = 80,
  showPaymentBadges = true,
  ctaLabel = 'Finaliser ma commande',
  allowPromo = true,
  deliverySteps = [],
}: CartDrawerProps) {
  const isMobile = useIsMobile?.() ?? false;
  const ref = useRef<HTMLDivElement>(null);

  // locale + href sécurisés
  const safeLocale = useMemo(() => (isValidLocaleTag(locale) ? locale : 'fr-FR'), [locale]);
  const checkoutHref = useMemo(() => (isValidLocaleTag(locale) ? `/${locale}/checkout` : '/fr/checkout'), [locale]);

  useEffect(() => {
    if (!open || !ref.current) return;
    gsap.fromTo(
      ref.current,
      { x: isMobile ? 0 : 40, y: isMobile ? 24 : 0, opacity: 0 },
      { x: 0, y: 0, opacity: 1, duration: 0.25, ease: 'power2.out' }
    );
  }, [open, isMobile]);

  // -------- subtotal sûr (évite NaN)
  const fallbackSubtotal = useMemo(() => {
    return items.reduce((acc, it) => {
      const unit = it.pairs?.prices?.totalNow != null ? num(it.pairs.prices.totalNow) : num(it.price);
      return acc + unit * num(it.quantity, 1);
    }, 0);
  }, [items]);

  const safeSubtotal = Number.isFinite(subtotal as number) ? num(subtotal) : fallbackSubtotal;
  const safeDiscount = num(discount, 0);

  // -------- totals
  const total = useMemo(() => Math.max(0, safeSubtotal + safeDiscount), [safeSubtotal, safeDiscount]);

  const shippingLeft =
    freeShippingThreshold && freeShippingThreshold > 0
      ? Math.max(0, num(freeShippingThreshold) - total)
      : null;

  // -------- promo input
  const [promo, setPromo] = useState('');
  const [applying, setApplying] = useState(false);
  const applyPromo = async () => {
    if (!onApplyPromo || !promo.trim()) return;
    setApplying(true);
    try {
      await onApplyPromo(promo.trim());
    } finally {
      setApplying(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isMobile ? 'bottom' : 'right'}
        className={cn(
          'p-0 break-words border-l border-white/10 bg-[#0a0a0a] text-white',
          isMobile
            ? 'h-[85vh] rounded-t-2xl'
            : 'w-full md:max-w-[520px] lg:max-w-[560px] xl:max-w-[600px]'
        )}
      >

        <div ref={ref} className="flex h-full flex-col">
          <SheetHeader className="px-6 pb-4 pt-6 text-left border-b border-white/5">
            <SheetTitle className="text-xl font-light tracking-wide text-white">
              {shopName ? `Votre panier (${items.length})` : 'Votre panier'}
            </SheetTitle>
          </SheetHeader>

          {/* list items */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                  <ShoppingCart className="w-6 h-6 text-white/20" />
                </div>
                <p className="text-sm text-neutral-500 font-medium">Votre panier est vide.</p>
                <Button variant="outline" onClick={() => onOpenChange(false)} className="border-white/10 text-white bg-transparent hover:bg-white hover:text-black">
                  Continuer mes achats
                </Button>
              </div>
            ) : (
              <ul className="space-y-4">
                {items.map((it) => {
                  const lineUnit =
                    it.pairs?.prices?.totalNow != null ? num(it.pairs.prices.totalNow) : num(it.price);
                  const qty = num(it.quantity, 1);
                  const lineTotal = lineUnit * qty;
                  const showOld = it.oldPrice != null ? num(it.oldPrice) : null;

                  const colorText = it.color ?? it.variantLabel ?? null;

                  return (
                    <li key={it.lineId} className="group relative rounded-xl border border-white/5 bg-white/5 p-4 transition-all hover:bg-white/10">
                      <div className="flex gap-4">
                        <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-black/50 border border-white/5">
                          {it.imageUrl ? (
                            <Image src={it.imageUrl} alt={it.title} fill sizes="96px" className="object-cover transition-transform group-hover:scale-105" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-white/20"><Package className="w-6 h-6" /></div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h3 className="truncate text-sm font-medium text-white pr-6">{it.title}</h3>
                              <button
                                className="absolute top-4 right-4 text-neutral-500 hover:text-red-400 transition-colors"
                                onClick={() => onRemove(it.lineId)}
                                aria-label="Supprimer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="mt-1 space-y-1">
                              {colorText && <p className="text-xs text-neutral-400 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>{colorText}</p>}
                              {it.size && <p className="text-xs text-neutral-400 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-neutral-600"></span>{it.size}</p>}
                            </div>
                          </div>

                          <div className="mt-3 flex items-end justify-between">
                            <div className="flex items-center rounded-lg border border-white/10 bg-black/20">
                              <button className="px-2.5 py-1.5 text-neutral-400 hover:text-white transition-colors" onClick={() => onDec(it.lineId)}>
                                <Minus className="h-3 w-3" />
                              </button>
                              <div className="min-w-[1.5rem] text-center text-xs font-medium text-white">{qty}</div>
                              <button className="px-2.5 py-1.5 text-neutral-400 hover:text-white transition-colors" onClick={() => onInc(it.lineId)}>
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <div className="text-right">
                              <div className="text-sm font-semibold text-white">{formatPrice(lineTotal, currency)}</div>
                              {showOld != null && (
                                <div className="text-xs text-neutral-500 line-through">{formatPrice(showOld * qty, currency)}</div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* footer */}
          <SheetFooter className="border-t border-white/10 bg-[#0a0a0a] p-6">
            <div className="w-full space-y-4">
              {/* Summary info */}
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400">Sous-total</span>
                  <span className="text-white font-medium">{formatPrice(safeSubtotal, currency)}</span>
                </div>
                {safeDiscount !== 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Réduction</span>
                    <span className="text-rose-400 font-medium">{formatPrice(safeDiscount, currency)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="text-base font-medium text-white">Total</span>
                  <span className="text-lg font-bold text-white">{formatPrice(total, currency)}</span>
                </div>
              </div>

              <div className="grid gap-3 pt-2">
                <Button
                  className="w-full h-12 text-base bg-white text-black hover:bg-neutral-200 rounded-lg font-medium shadow-none"
                  onClick={onCheckout}
                  disabled={items.length === 0}
                >
                  {ctaLabel}
                </Button>

                {showPaymentBadges && (
                  <div className="opacity-60 scale-90 origin-center">
                    <PaymentMethodsSolena />
                  </div>
                )}
              </div>
            </div>
          </SheetFooter>
        </div>
      </SheetContent>
    </Sheet>
  );
}
