'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { Shop } from '@/types/shop';

const ShopContext = createContext<Shop | null>(null);

// ✅ Hook unique à utiliser partout dans ton front
export function useCurrentShop() {
  return useContext(ShopContext);
}

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [shop, setShop] = useState<Shop | null>(null);

  useEffect(() => {
    const fetchShop = async () => {
      const hostname = window.location.hostname;
      const customDomain = hostname === 'localhost' ? 'freshmode.fr' : hostname;
      try {
        const res = await fetch('/api/shops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ hostname, custom_domain: customDomain }),
        });
        const data = await res.json();
        setShop(data.shop);
      } catch (err) {
        setShop(null);
      }
    };
    fetchShop();
  }, []);

  return <ShopContext.Provider value={shop}>{children}</ShopContext.Provider>;
}
