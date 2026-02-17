'use client';

import { useEffect, useState } from 'react';

type Props = { orderId: string; locale: string };

export default function RestoreCartFromLead({ orderId, locale }: Props) {
  const [ok, setOk] = useState<boolean>(false);
  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch(`/api/tm/lead-cart?orderId=${encodeURIComponent(orderId)}`, { cache: 'no-store' });
        if (!resp.ok) return;
        const json = await resp.json();
        if (!json?.ok) return;

        const cart = json.cart;
        const expiresAt = json.expiresAt;

        // Write main cart
        try { localStorage.setItem('tm_cart', JSON.stringify(cart)); } catch {}
        // Snapshot helper for UI if used elsewhere
        try { localStorage.setItem('tm_cart_snapshot', JSON.stringify({ cart, savedAt: Date.now() })); } catch {}

        // If expired, we still save it so user sees the snapshot; checkout will reject on init anyway
        setOk(true);
      } catch {
        // ignore
      }
    })();
  }, [orderId]);

  // No UI, just a tiny hint
  return ok ? <span hidden data-cart-restored="1" /> : null;
}
