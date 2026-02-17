"use client";

import { useEffect } from "react";
import { trackFb, genEventId } from "@/lib/tracking/fb";

type Props = {
  /** identifiant stable de l’événement côté DB (id ou slug) */
  contentId: string;
  /** libellé pour Meta */
  title: string;
  /** prix affiché (en euros) */
  value?: number | null;
  /** pour filtrer côté Meta */
  category?: string; // "event"
  /** routage optionnel pour ton proxy */
  shopSlug?: string;  // "acces-concert"
  templateSlug?: string; // "ticketmaster"
};

export default function TrackViewEvent({
  contentId,
  title,
  value,
  category = "event",
  shopSlug = "acces-concert",
  templateSlug = "ticketmaster",
}: Props) {
  useEffect(() => {
    if (!contentId) return;

    const eventId = genEventId("VC"); // ex VC_...

    // On trace au premier mount
    trackFb(
      shopSlug,
      "ViewContent",
      {
        content_ids: [contentId],
        content_type: "product",
        content_name: title,
        value: typeof value === "number" ? value : undefined,
        currency: "EUR",
        content_category: category,
      },
      { eventId, shopSlug, templateSlug }
    );

    // logs debug utiles en prod
    // (ils n’apparaissent pas si tu as minifié/strippé console)
    // mais côté /api/fb-event tu verras bien l’event
    // avec [FB-EVENT] et [FB-COOKIES]
    // eslint-disable-next-line no-console
    console.log("[FB][ViewContent] sent", {
      contentId,
      title,
      value,
      eventId,
      shopSlug,
    });
  }, [contentId, title, value, category, shopSlug, templateSlug]);

  return null;
}
