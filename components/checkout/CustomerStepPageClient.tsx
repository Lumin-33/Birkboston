'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import CustomerStep from '@/components/checkout/customer-step';
import type { Customer } from '@/types/customer';
import { CheckoutProvider } from '@/components/checkout/checkout-provider';

type Props = { locale: string };

const CustomerStepPageClient: React.FC<Props> = ({ locale }) => {
  const router = useRouter();
  const sp = useSearchParams();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [total, setTotal] = useState<number>(0);
  const [discount, setDiscount] = useState<number>(0);
  const [shopId, setShopId] = useState<string>(''); // 👈

  // 👉 myTotal : valeur brute depuis localStorage
  const [myTotal, setMyTotal] = useState<number>(total);

  useEffect(() => {
    if (typeof window !== "undefined") {
      console.log(`la valeur du local storage ${localStorage.getItem("checkout_total") }`)
      const lsTotal = Number(localStorage.getItem("checkout_total") || 0);
      if (Number.isFinite(lsTotal) && lsTotal > 0) {
        setMyTotal(lsTotal);
      }
    }
  }, []);

  // Récup shopId via query -> localStorage (fallback)
  useEffect(() => {
    let sid = sp.get('shopId') || sp.get('shop_id') || '';
    if (!sid && typeof window !== 'undefined') {
      sid =
        localStorage.getItem('shop_id') ||
        localStorage.getItem('current_shop_id') ||
        '';
    }
    setShopId(sid || '');
  }, [sp]);

  const promoCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return sp.get('promo') || localStorage.getItem('checkout_promo_code') || '';
  }, [sp]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('customerInfo');
      if (raw) setCustomer(JSON.parse(raw));
    } catch { }

    const fromLS = Number(localStorage.getItem('checkout_total') || 0);
    if (Number.isFinite(fromLS) && fromLS > 0) {
      setTotal(fromLS);
      
      return;
    }
    try {
      const rawCart = localStorage.getItem('checkout_cart');
      const items = rawCart ? JSON.parse(rawCart) : [];
      const sum = Array.isArray(items)
        ? items.reduce((s: number, it: any) => {
          const unit =
            typeof it.item_price === 'number'
              ? it.item_price
              : typeof it.price === 'number'
                ? it.price
                : 0;
          const qty = Number(it.quantity ?? 1);
          return s + unit * (Number.isFinite(qty) ? qty : 1);
        }, 0)
        : 0;
      setTotal(Number(sum.toFixed(2)));
    } catch { }
  }, []);

  useEffect(() => {
    const d = Number(sp.get('discount'));
    if (Number.isFinite(d) && d > 0) setDiscount(d);
  }, [sp]);

  const previousStep = () =>
    router.push(`/${locale}/cart${promoCode ? `?promo=${promoCode}` : ''}`);

  const nextStep = () => { }; // non utilisé ici

  const content = (
    <CustomerStep
      customer={customer}
      setCustomer={(c) => setCustomer(c)}
      previousStep={previousStep}
      nextStep={nextStep}
      // total={total} avant
      total={total}
      discount={discount}
      promoCode={promoCode}
      locale={locale}
    />
  );

  // 👉 On passe bien shopId au provider pour éviter l'erreur TS
  return <CheckoutProvider shopId={shopId}>{content}</CheckoutProvider>;
};

export default CustomerStepPageClient;
