"use client";

import { useEffect } from "react";
import { trackFb, genEventId } from "@/lib/tracking/fb";

/**
 * Délégation globale : écoute tous les clics.
 * Pour fiabiliser, on lit d'abord data-* si dispo :
 *  - data-content-id
 *  - data-content-name
 *  - data-price (en euros)
 *  - data-qty
 *
 * Sinon, on essaie de remonter dans le DOM et de récupérer
 * un id/slug présent dans l’URL ou l’élément parent.
 */
export default function TrackAddToCart({
  shopSlug = "acces-concert",
  templateSlug = "ticketmaster",
}: { shopSlug?: string; templateSlug?: string }) {
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      // On remonte au bouton cliqué
      const btn = (target.closest("[data-track-atc]") ||
                   target.closest("[data-action='add-to-cart']") ||
                   target.closest("button") ||
                   target.closest("a")) as HTMLElement | null;
      if (!btn) return;

      // Heuristique : textes usuels
      const txt = (btn.textContent || "").toLowerCase();
      const looksLikeATC = /\b(ajouter|réserver|add to cart|add-to-cart|ajout)\b/.test(txt);
      const explicitAttr  = btn.hasAttribute("data-track-atc");

      if (!looksLikeATC && !explicitAttr) return;

      // lecture data-*
      const parent = (btn.parentElement || btn);
      const contentId =
        btn.getAttribute("data-content-id") ||
        parent.getAttribute("data-content-id") ||
        ""; // si vide, on essaie depuis l’URL de la page
      const name =
        btn.getAttribute("data-content-name") ||
        parent.getAttribute("data-content-name") ||
        document.title || "Event";
      const qtyStr =
        btn.getAttribute("data-qty") ||
        parent.getAttribute("data-qty") ||
        "1";
      const priceStr =
        btn.getAttribute("data-price") ||
        parent.getAttribute("data-price") ||
        "";
      const qty = Number(qtyStr) > 0 ? Number(qtyStr) : 1;
      const price = priceStr ? Number(priceStr) : undefined;

      // fallback id depuis l’URL (slug)
      let cid = contentId;
      if (!cid && typeof window !== "undefined") {
        try {
          const m = window.location.pathname.match(/events\/([^/?#]+)/i);
          if (m && m[1]) cid = decodeURIComponent(m[1]);
        } catch {}
      }
      if (!cid) return;

      const eventId = genEventId("ATC");

      trackFb(
        shopSlug,
        "AddToCart",
        {
          content_ids: [cid],
          content_type: "product",
          content_name: name,
          value: typeof price === "number" ? price : undefined,
          currency: "EUR",
          content_category: "event",
          num_items: qty,
          contents: [{ id: cid, quantity: qty, item_price: price }],
        },
        { eventId, shopSlug, templateSlug }
      );

      // eslint-disable-next-line no-console
      console.log("[FB][AddToCart] sent", { cid, name, qty, price, eventId });
    };

    document.addEventListener("click", handler, true);
    return () => document.removeEventListener("click", handler, true);
  }, [shopSlug, templateSlug]);

  return null;
}
