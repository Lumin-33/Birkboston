// lib/tracking/fb-cookies.ts
// Lecture _fbp/_fbc sans les modifier. Regex "souple" pour éviter les faux négatifs.

const FBC_RX = /^fb\.1\.\d+\.[A-Za-z0-9_-]+$/;
const FBP_RX = /^fb\.1\.\d+\.\d+$/;

/* ======= Serveur (API routes / Server Components) ======= */
export async function readFbcServer(): Promise<string | undefined> {
  try {
    // lazy import → évite d’exécuter dans le client
    const { cookies } = await import("next/headers");
    const v: string | undefined = (await cookies()).get("_fbc")?.value;
    return v && FBC_RX.test(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

export async function readFbpServer(): Promise<string | undefined> {
  try {
    const { cookies } = await import("next/headers");
    const v: string | undefined = (await cookies()).get("_fbp")?.value;
    return v && FBP_RX.test(v) ? v : undefined;
  } catch {
    return undefined;
  }
}

/* ======= Client (Components "use client") ======= */
export function readFbpFbcClient(): { fbp?: string; fbc?: string } {
  if (typeof document === "undefined") return {};
  const map = Object.fromEntries(
    document.cookie.split(";").map((c) => {
      const [k, ...v] = c.trim().split("=");
      return [k, v.join("=")];
    })
  ) as Record<string, string>;

  const fbc = map._fbc && FBC_RX.test(map._fbc) ? map._fbc : undefined;
  const fbp = map._fbp && FBP_RX.test(map._fbp) ? map._fbp : undefined;
  return { fbp, fbc };
}

/* ======= Helper universel ======= */
export async function getFbCookies(): Promise<{ fbp?: string; fbc?: string }> {
  if (typeof window !== "undefined") {
    // client-side
    return readFbpFbcClient();
  }
  // server-side
  const fbp = await readFbpServer();
  const fbc = await readFbcServer();

  console.log("[FB-COOKIES][DEBUG]", { fbp, fbc });
  return { fbp, fbc };
}
