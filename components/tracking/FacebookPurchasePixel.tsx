// components/tracking/FacebookPurchasePixel.tsx
"use client";
import { useEffect } from "react";
import { trackPurchase } from "@/lib/facebook";
import { getTestEventCode } from "@/lib/facebook/test-event-code";
import { getFbCookies } from "@/lib/tracking/fb-cookies";

type ProductType = {
  id?: string;
  product_id?: string;
  quantity: number;
  item_price?: number;
  price?: number;
  name?: string;
  category?: string;
  brand?: string;
  image?: string;
};

type FacebookProduct = {
  id: string;
  quantity: number;
  item_price: number;
  name?: string;
  category?: string;
  brand?: string;
  image?: string;
};

type PurchaseProps = {
  orderId: string;
  amount: number;
  currency?: string;
  products: ProductType[];
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  zip?: string;
  city?: string;
  country?: string;
};

export default function FacebookPurchasePixel({
  orderId,
  amount,
  currency = "EUR",
  products,
  email,
  phone,
  firstName,
  lastName,
  zip,
  city,
  country,
}: PurchaseProps) {
  useEffect(() => {
    const TRACK_KEY = `fb_purchase_tracked_${orderId}`;
    if (typeof window === "undefined" || sessionStorage.getItem(TRACK_KEY)) return;

    // Mapping ultra-robuste produits
    const itemsForFB: FacebookProduct[] = products
      .map((p) => {
        const item_price =
          typeof p.item_price === "number"
            ? p.item_price
            : typeof p.price === "number"
            ? p.price
            : typeof amount === "number"
            ? amount
            : 0;
        return {
          id: p.product_id || p.id || "",
          quantity: p.quantity,
          item_price,
          name: p.name,
          category: p.category,
          brand: p.brand,
          image: p.image,
        };
      })
      .filter(
        (i) =>
          !!i.id &&
          typeof i.item_price === "number" &&
          !isNaN(i.item_price) &&
          i.item_price > 0
      );

    if (!itemsForFB.length) {
      console.warn("[FB PIXEL DEBUG] Aucun produit valide à tracker (id ou prix manquant)");
      return;
    }

    // 1. Pixel navigateur classique
    trackPurchase({
      orderId,
      total: amount,
      items: itemsForFB,
      email,
      phone,
    });

    sessionStorage.setItem(TRACK_KEY, "1");
    console.log("✅ FB Pixel Purchase (via trackPurchase) envoyé", { orderId, amount, itemsForFB });

    // 2. Conversion API backend (CAPI) avec full data + log de la réponse !
    (async () => {
      try {
        const { fbp, fbc } = await getFbCookies(); // ✅ FIX: ajout de await
        const event_source_url = window.location.href;
        const test_event_code = getTestEventCode();

        const res = await fetch("/api/fb-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventName: "Purchase",
            event_id: orderId,
            orderId,
            value: amount,
            currency,
            items: itemsForFB,
            email,
            phone,
            firstName,
            lastName,
            zip,
            city,
            country,
            event_source_url,
            action_source: "website",
            fbp,
            fbc,
            test_event_code,
          }),
        });
        const responseData = await res.json();
        if (res.ok) {
          console.log("✅ [FB CAPI] /api/fb-event Purchase success:", responseData);
        } else {
          console.error("❌ [FB CAPI] /api/fb-event Purchase error:", responseData);
        }
      } catch (err) {
        console.error("❌ Erreur CAPI browser → server :", err);
      }
    })();
  }, [
    orderId,
    amount,
    currency,
    products,
    email,
    phone,
    firstName,
    lastName,
    zip,
    city,
    country,
  ]);

  return null;
}
