"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext } from "react";

const PageTitleContext = createContext<string>("");

export function usePageTitle() {
  return useContext(PageTitleContext);
}

export function PageTitleProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() ?? '';
  
  const getPageTitle = () => {
    if (pathname?.includes("/products")) return "Produits";
    if (pathname?.includes("/orders")) return "Commandes";
    if (pathname?.includes("/stats")) return "Statistiques";
    if (pathname?.includes("/settings")) return "Paramètres";
    return "Tableau de bord";
  };

  return (
    <PageTitleContext.Provider value={getPageTitle()}>
      {children}
    </PageTitleContext.Provider>
  );
}