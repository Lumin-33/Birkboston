// scripts/test-ticketmaster-utils.ts
/**
 * Tests utilitaires pour Ticketmaster :
 *  - resolveFbNamespace (tracking namespace)
 *  - isFullTemplate (layout chrome)
 *
 * Exécution :
 *   npx ts-node -P tsconfig.scripts.json scripts/test-ticketmaster-utils.ts
 */

type Shop = {
  template?: string | null;
  slug?: string | null;
  theme_config?: { template?: string | null };
};

function isSolenaHost(host?: string | null): boolean {
  return (host || "").toLowerCase().includes("solena-paris.com");
}

/* ---------- resolveFbNamespace ---------- */
function resolveFbNamespace(shop: Shop | null, host?: string | null): string | null {
  const tpl = (shop?.theme_config?.template || shop?.template || "").toLowerCase();
  const slug = (shop?.slug || "").toLowerCase();

  const MAP: Record<string, string> = {
    birkboston: "solena-birkboston",
    solena: "solena-birkboston",
    ticketmaster: "template-ticketmaster",
  };

  if (MAP[tpl]) return MAP[tpl];
  if (slug === "acces-concerts") return "template-ticketmaster";
  if (isSolenaHost(host)) return "solena-birkboston";

  return null;
}

/* ---------- isFullTemplate ---------- */
function isFullTemplate(shop: Shop | null, host?: string | null): boolean {
  const tpl = (shop?.theme_config?.template || shop?.template || "").toLowerCase();
  const slug = (shop?.slug || "").toLowerCase();

  return (
    tpl === "birkboston" ||
    tpl === "solena" ||
    tpl === "acces-concerts" ||
    slug === "solena" ||
    isSolenaHost(host)
  );
}

/* ---------- Cas de test ---------- */
const tests: { shop: Shop | null; host: string }[] = [
  { shop: { template: "birkboston" }, host: "freshmode.fr" },
  { shop: { template: "solena" }, host: "solena-paris.com" },
  { shop: { template: "acces-concerts" }, host: "acces-concerts.fr" },
  { shop: { slug: "acces-concerts" }, host: "acces-concerts.fr" },
  { shop: null, host: "solena-paris.com" },
  { shop: { template: "luxury" }, host: "luxury.fr" },
];

/* ---------- Exécution ---------- */
console.log("=== Résultats resolveFbNamespace ===");
for (const t of tests) {
  console.log(
    `tpl=${t.shop?.template || "-"}, slug=${t.shop?.slug || "-"}, host=${t.host} →`,
    resolveFbNamespace(t.shop, t.host)
  );
}

console.log("\n=== Résultats isFullTemplate ===");
for (const t of tests) {
  console.log(
    `tpl=${t.shop?.template || "-"}, slug=${t.shop?.slug || "-"}, host=${t.host} →`,
    isFullTemplate(t.shop, t.host)
  );
}
