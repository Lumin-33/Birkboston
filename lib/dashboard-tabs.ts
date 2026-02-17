// lib/dashboard-tabs.ts
export const DASHBOARD_TABS = [
  { key: "products", label: "Produits", href: "/dashboard/products", roles: ["admin", "collaborateur"] },
  { key: "orders",   label: "Commandes", href: "/dashboard/orders",   roles: ["admin"] },
  { key: "stats",    label: "Statistiques", href: "/dashboard/stats", roles: ["admin"] },
  { key: "shops",    label: "Boutiques", href: "/dashboard/shops",    roles: ["admin"] },
  { key: "settings", label: "Paramètres", href: "/dashboard/settings", roles: ["admin"] },

  // ⬇️ nouveaux
  { key: "leads",    label: "Leads",      href: "/dashboard/leads",    roles: ["admin"] },
  { key: "events",   label: "Événements", href: "/dashboard/events",   roles: ["admin","collaborateur"] },
];