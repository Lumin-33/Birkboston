//components/checkout/multi-step-checkout.tsx
"use client";

import type { Customer } from '@/types/customer';
import { useState } from 'react';
import { CustomerStep } from './customer-step';
import { PaymentStep } from './payment-step';
import { useCheckout } from './checkout-provider';
import { useRouter, useParams } from 'next/navigation';

export default function MultiStepCheckout() {
  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const { orderTrackingId } = useCheckout();

  // Récupère le locale via useParams (Next.js app router)
  const params = useParams();
  const locale =
    Array.isArray(params?.locale) ? params.locale[0] : params?.locale || "fr";
  const router = useRouter();

  // Récupère le total, la remise et le code promo appliqués (vérité = localStorage du panier)
  const totalFromCart = typeof window !== 'undefined'
    ? parseFloat(localStorage.getItem('checkout_total') || "0")
    : 0;
  const discountFromCart = typeof window !== 'undefined'
    ? parseFloat(localStorage.getItem('checkout_discount') || "0")
    : 0;
  const promoCodeFromCart = typeof window !== 'undefined'
    ? localStorage.getItem('checkout_promo_code') || ""
    : "";

  const previousStep = () => {
    if (step === 1) {
      router.push(`/${locale}/cart`);
    } else {
      setStep((prev) => prev - 1);
    }
  };

  // PATCH : Garantit que le trackingId est bien dans l'URL avant paiement
  const goToPaymentStep = () => {
    const url = new URL(window.location.href);
    if (!url.searchParams.get("orderTrackingId") && orderTrackingId) {
      url.searchParams.set("orderTrackingId", orderTrackingId);
      window.location.replace(url.toString()); // Force reload navigateur
      return;
    }
    setStep(2);
  };

  if (step === 1) {
    return (
      <CustomerStep
        customer={customer}
        setCustomer={setCustomer}
        total={totalFromCart}
        discount={discountFromCart}
        promoCode={promoCodeFromCart}
        nextStep={goToPaymentStep}
        previousStep={previousStep} locale={locale}      />
    );
  }

  if (step === 2) {
    <PaymentStep locale={locale} />
  }

  return <p className="text-center mt-8">Commande terminée.</p>;
}
