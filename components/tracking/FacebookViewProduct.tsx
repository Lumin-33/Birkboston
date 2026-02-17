// components/tracking/FacebookViewProduct.tsx
"use client";

import { useEffect } from "react";
import { getTestEventCode } from "@/lib/facebook/test-event-code";
import { getFbCookies } from "@/lib/tracking/fb-cookies";

type FacebookViewProductProps = {
  productId: string;
  productName: string;
  price: number;
  category?: string;
  email?: string;
  phone?: string;
};

export default function FacebookViewProduct({
  productId,
  productName,
  price,
  category,
  email,
  phone,
}: FacebookViewProductProps) {
  useEffect(() => {
    // 🔹 Génération event_id unique (partagé Pixel + CAPI)
    const event_id = `VC_${productId}_${Date.now()}`;
    const TRACK_KEY = `fb_viewcontent_${event_id}`;

    // ---- 1) Pixel Browser ----
    if (
      typeof window !== "undefined" &&
      typeof window.fbq === "function" &&
      !sessionStorage.getItem(TRACK_KEY)
    ) {
      window.fbq(
        "track",
        "ViewContent",
        {
          content_ids: [productId],
          content_type: "product",
          content_name: productName,
          value: price,
          currency: "EUR",
          content_category: category || undefined,
        },
        { eventID: event_id } // ✅ même ID côté client
      );
      sessionStorage.setItem(TRACK_KEY, "1");
      console.log("👀 [FB Pixel] ViewContent envoyé:", {
        productId,
        event_id,
        price,
        category,
      });
    }

    // ---- 2) API → CAPI ----
    (async () => {
      try {
        const { fbp, fbc } = await getFbCookies(); // ✅ async maintenant
        const event_source_url = window?.location?.href || "";
        const test_event_code = getTestEventCode();

        const body = {
          eventName: "ViewContent",
          event_id, // ✅ le même que Pixel
          content_ids: [productId],
          content_type: "product",
          content_name: productName,
          value: price,
          currency: "EUR",
          content_category: category || undefined,
          event_source_url,
          action_source: "website",
          fbp,
          fbc,
          email,
          phone,
          test_event_code,
        };

        const res = await fetch("/api/fb-event", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const responseData = await res.json();

        if (res.ok) {
          console.log("✅ [FB CAPI] ViewContent success:", {
            event_id,
            response: responseData,
          });
        } else {
          console.error("❌ [FB CAPI] ViewContent error:", responseData);
        }
      } catch (err) {
        console.error("❌ Erreur FB CAPI ViewContent :", err);
      }
    })();
  }, [productId, productName, price, category, email, phone]);

  return null;
}
