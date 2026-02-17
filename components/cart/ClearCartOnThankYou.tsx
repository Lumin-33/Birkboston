// components/cart/ClearCartOnThankYou.tsx
"use client";
import { useEffect } from "react";
import { useCheckout } from "../checkout/checkout-provider";

// Vider à la fois le localStorage ET le state du provider
export default function ClearCartOnThankYou() {
    const { clearCart } = useCheckout?.() || {};
    useEffect(() => {
        try {
            // Clear localStorage (tous les scénarios)
            localStorage.removeItem("checkout_cart");
            localStorage.removeItem("checkout_total");
            localStorage.removeItem("current_order_id");
            localStorage.removeItem("promo_code");
            // Clear React state (si provider dispo)
            clearCart?.();
        } catch (err) {
            // silent
        }
    }, []);
    return null;
}
