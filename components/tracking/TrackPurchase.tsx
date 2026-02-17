"use client";
// components/tracking/TrackPurchase.tsx

import { useEffect } from "react";
import { trackFb, genEventId } from "@/lib/tracking/fb";

type Item = { id: string; quantity?: number; item_price?: number };
export default function TrackPurchase({
  orderId,
  amount,
  currency = "EUR",
  items,
  email,
  phone,
  zip,
  city,
  country,
  shopSlug = "acces-concert",
  templateSlug = "ticketmaster",
}: {
  orderId: string;
  amount: number;
  currency?: string;
  items: Item[];
  email?: string;
  phone?: string;
  zip?: string;
  city?: string;
  country?: string;
  shopSlug?: string;
  templateSlug?: string;
}) {
  useEffect(() => {
    if (!orderId || !(amount > 0)) return;
    const eventId = orderId; // dédup forte client/serveur

    trackFb(
      shopSlug,
      "Purchase",
      {
        orderId,
        value: amount,
        currency,
        content_type: "product",
        content_category: "event",
        contents: items?.length ? items : undefined,
        num_items: items?.reduce((a, c) => a + (Number(c.quantity) || 0), 0),
      },
      { eventId, email, phone, zip, city, country, shopSlug, templateSlug }
    );

    // eslint-disable-next-line no-console
    console.log("[FB][Purchase] sent", { orderId, amount, itemsCount: items?.length || 0 });
  }, [orderId, amount, currency, items, email, phone, zip, city, country, shopSlug, templateSlug]);

  return null;
}
