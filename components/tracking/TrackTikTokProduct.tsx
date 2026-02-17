"use client";

import { useEffect, useRef } from "react";

interface TrackTikTokProductProps {
  id: string;
  name: string;
  price: number;
  currency?: string;
  category?: string;
}

export default function TrackTikTokProduct({
  id,
  name,
  price,
  currency = "EUR",
  category,
}: TrackTikTokProductProps) {
  const tracked = useRef(false);

  useEffect(() => {
    if (tracked.current) return;

    const payload = {
      event: "ViewContent",
      url: window.location.href,
      properties: {
        content_id: id,
        content_name: name,
        content_type: "product",
        content_category: category,
        value: price,
        currency,
      },
      user: {
        ip: undefined, // Optionnel, TikTok peut récupérer automatiquement via headers
        user_agent: navigator.userAgent,
      },
    };

    // 👉 CAPI (server-side)
    fetch("/api/tiktok-event", {
      method: "POST",
      body: JSON.stringify(payload),
    }).catch((err) => {
      console.error("TikTok CAPI error:", err);
    });

    // 👉 Pixel JS (client-side)
    if (
      typeof window !== "undefined" &&
      typeof window.ttq === "object" &&
      typeof window.ttq.track === "function"
    ) {
      window.ttq.track("ViewContent", {
        content_id: id,
        content_name: name,
        content_type: "product",
        value: price,
        currency,
        content_category: category,
      });
    }

    tracked.current = true;
  }, [id, name, price, currency, category]);

  return null;
}
