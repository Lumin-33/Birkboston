//components/layout/Header.tsx
"use client";
import { usePathname } from "next/navigation";

const PAGE_TITLES: { [key: string]: string } = {
  "/dashboard": "Tableau de bord",
  "/dashboard/shops": "Boutiques",
  "/dashboard/products": "Produits",
  "/dashboard/stats": "Statistiques",
  "/dashboard/orders": "Commandes",
  "/dashboard/suppliers": "Fournisseurs",
  "/dashboard/settings": "Paramètres",
  "/dashboard/shops/connect": "Plug boutique",
};

export function DashboardHeader() {
  const pathname = usePathname();
  const clean = pathname?.split("?")[0].replace(/\/$/, "") ?? "/dashboard";
  const pageTitle =
    PAGE_TITLES[clean] ||
    Object.entries(PAGE_TITLES).find(([k]) => clean.startsWith(k))?.[1] ||
    "Dashboard";
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-4 md:px-6">
      <h1 className="text-2xl font-semibold text-[#13C49B]">{pageTitle}</h1>
      {/* ... */}
    </header>
  );
}
