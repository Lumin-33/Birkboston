"use client";

import { useState } from "react";
import type { Customer } from "@/types/customer";
import { useCart } from "./use-cart";

const n = (v: any, d = 0) => (Number.isFinite(+v) ? +v : d);

export function useCheckout() {
  const cartApi: any = useCart();

  // Normalise la source: ancien hook -> cart[], nouveau hook -> items[]
  const cart: any[] = Array.isArray(cartApi?.cart)
    ? cartApi.cart
    : Array.isArray(cartApi?.items)
    ? cartApi.items
    : [];

  const [step, setStep] = useState(1);
  const [customer, setCustomer] = useState<Customer | null>(null);

  // total générique (gère lot 2 paires si présent)
  const total = cart.reduce((acc, it) => {
    // Nouveau schéma (CartLine du tiroir)
    if (it?.pairs?.prices?.totalNow != null) {
      return acc + n(it.pairs.prices.totalNow) * n(it.quantity, 1);
    }
    // Ancien schéma (item.product.*)
    const unit =
      typeof it?.price === "function"
        ? n(it.price(1))
        : n(it?.product?.price_flash ?? it?.product?.price ?? it?.price ?? 0);
    return acc + unit * n(it.quantity, 1);
  }, 0);

  const nextStep = () => setStep((prev) => Math.min(prev + 1, 3));
  const previousStep = () => setStep((prev) => Math.max(prev - 1, 1));

  return {
    step,
    nextStep,
    previousStep,
    cart,          // ← reste un tableau, normalisé
    customer,
    setCustomer,
    total,
  };
}
