//components/layout/DashboardHeader.tsx
 "use client";
import { usePathname } from "next/navigation";

export function DashboardHeader() {
  const pathname = usePathname();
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

  function getTitle(path: string) {
    const clean = path.split("?")[0].replace(/\/$/, "");
    if (PAGE_TITLES[clean]) return PAGE_TITLES[clean];
    const found = Object.entries(PAGE_TITLES).find(([k]) => clean.startsWith(k));
    return found ? found[1] : "Dashboard";
  }
  const pageTitle = getTitle(pathname || "/dashboard");

  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-4 md:px-6">
      <h1 className="text-2xl font-semibold text-[#13C49B]">{pageTitle}</h1>
      {/* Ajoute ici ton bouton logout/user... */}
    </header>
  );
}
