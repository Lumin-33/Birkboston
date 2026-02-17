"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ThemeConfig = {
  template: string;
  primaryColor: string;
  secondaryColor: string;
  components: string[];
};

type CreateShopPayload = {
  name: string;
  slug: string;
  supplier_id: string;
  custom_domain: string;
  template?: string;
  theme_config: ThemeConfig;
  settings?: Record<string, any>;
};

export function useCreateShop() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createShop(payload: CreateShopPayload) {
    setLoading(true);
    setError(null);

    const res = await fetch("/api/dashboard/shops", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Erreur inconnue");
    } else {
        // Tu peux router où tu veux après création, ex :
        router.push(`/dashboard/shops/${data.shop.slug}/edit`);
    }

    setLoading(false);
  }

  return { createShop, loading, error };
}
