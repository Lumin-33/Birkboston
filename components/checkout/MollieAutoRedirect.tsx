// components/checkout/MollieAutoRedirect.tsx
'use client';
import { useEffect } from 'react';
export default function MollieAutoRedirect({ url }: { url: string }) {
  useEffect(() => {
    window.location.href = url;
  }, [url]);
  return <p>Redirection vers Mollie…</p>;
}
