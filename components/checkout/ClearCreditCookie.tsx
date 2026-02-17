'use client';

import { useEffect } from 'react';

export default function ClearCreditCookie() {
  useEffect(() => {
    const names = ['tm_credit_amount_cents', 'tm_credit_info', 'tm_credit_token'];
    // Cookies (client)
    for (const n of names) {
      document.cookie = `${n}=; Max-Age=0; Path=/`;
    }
    // Fallbacks éventuels
    try { localStorage.removeItem('tm_credit_info'); } catch {}
    try { sessionStorage.removeItem('tm_credit_info'); } catch {}
  }, []);
  return null;
}
