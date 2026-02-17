"use client";
// components/tracking/TrackPageView.tsx

import { useEffect } from "react";
import { trackFb, genEventId } from "@/lib/tracking/fb";

export default function TrackPageView({
  shopSlug = "acces-concert",
  templateSlug = "ticketmaster",
}: {
  shopSlug?: string;
  templateSlug?: string;
}) {
  useEffect(() => {
    const eventId = genEventId("PV");

    trackFb(
      shopSlug,
      "PageView",
      {
        content_category: "event",
        content_type: "product",
        currency: "EUR",
      },
      { eventId, shopSlug, templateSlug }
    );

    // eslint-disable-next-line no-console
    console.log("[FB][PageView] sent", { eventId, shopSlug, templateSlug });
  }, [shopSlug, templateSlug]);

  return null;
}
