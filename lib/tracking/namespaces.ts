// lib/tracking/namespaces.ts
export type TrackingNamespace =
  | "acces-concert"
  | "birkboston"
  | "ticketmaster"
  | (string & {});

/** Config Pixel/CAPI */
type FbCfg = {
  pixelId?: string;
  capiToken?: string;
  testEventCode?: string;
};

/** Regroupe l'accès aux ENV (compat legacy gardée) */
const ENV = {
  // Template Ticketmaster (nouveau schéma)
  pixel_tm_public: process.env.NEXT_PUBLIC_FB_PIXEL_TEMPLATE_TICKETMASTER,
  capi_tm_server: process.env.FB_CAPI_TOKEN_TEMPLATE_TICKETMASTER,
  test_tm_public: process.env.NEXT_PUBLIC_FB_TEST_EVENT_CODE_TEMPLATE_TICKETMASTER,
  test_tm_server: process.env.FB_TEST_EVENT_CODE_TEMPLATE_TICKETMASTER,

  // Fallback legacy
  legacy_public: process.env.NEXT_PUBLIC_FB_PIXEL_ID,
  legacy_server: process.env.FB_ACCESS_TOKEN,
  legacy_test_public: process.env.NEXT_PUBLIC_FB_TEST_EVENT_CODE,
  legacy_test_server: process.env.FB_TEST_EVENT_CODE,
};

// (optionnel) Debug build
console.log("[FB-ENV][DEBUG]", {
  pixel_tm_public: ENV.pixel_tm_public,
  capi_tm_server: ENV.capi_tm_server,
  test_tm_public: ENV.test_tm_public,
  test_tm_server: ENV.test_tm_server,
  legacy_public: ENV.legacy_public,
  legacy_server: ENV.legacy_server,
  legacy_test_public: ENV.legacy_test_public,
  legacy_test_server: ENV.legacy_test_server,
});

/** Config par namespace */
export const FB_BY_NAMESPACE: Record<string, FbCfg> = {
  // ⚡ acces-concert (nouveau domaine)
  "acces-concert": {
    pixelId: ENV.pixel_tm_public,
    capiToken: ENV.capi_tm_server,
    testEventCode: ENV.test_tm_public || ENV.test_tm_server,
  },

  ticketmaster: {
    pixelId: ENV.pixel_tm_public || ENV.legacy_public,
    capiToken: ENV.capi_tm_server || ENV.legacy_server,
    testEventCode:
      ENV.test_tm_public ||
      ENV.test_tm_server ||
      ENV.legacy_test_public ||
      ENV.legacy_test_server,
  },

  birkboston: {
    pixelId: ENV.pixel_tm_public || ENV.legacy_public,
    capiToken: ENV.capi_tm_server || ENV.legacy_server,
    testEventCode:
      ENV.test_tm_public ||
      ENV.test_tm_server ||
      ENV.legacy_test_public ||
      ENV.legacy_test_server,
  },
} as const;

/** Récupère la config d'un namespace, avec fallback legacy */
export function getFbConfig(ns?: string): FbCfg {
  const key = (ns || "").toLowerCase();
  return (
    FB_BY_NAMESPACE[key] || {
      pixelId: ENV.legacy_public,
      capiToken: ENV.legacy_server,
      testEventCode: ENV.legacy_test_public || ENV.legacy_test_server,
    }
  );
}

/** Résolution robuste du namespace depuis différents indices */
export function resolveNamespace({
  shopSlug,
  templateSlug,
  namespace,
}: {
  shopSlug?: string | null;
  templateSlug?: string | null;
  namespace?: string | null;
}) {
  const tried: string[] = [];
  let key = (namespace || templateSlug || shopSlug || "acces-concert")
    .toString()
    .toLowerCase();

  // ancien alias éventuel
  if (key === "solena") key = "birkboston";
  tried.push(key);

  if (!FB_BY_NAMESPACE[key]) {
    key = "acces-concert";
    tried.push(key);
  }

  return { namespace: key as TrackingNamespace, config: getFbConfig(key), tried };
}
