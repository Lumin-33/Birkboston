/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/permissions/getDashboardAccess.ts

export type DashboardAccess = {
  role?: "admin" | "collaborateur" | string | null;
  enabled_tabs?: string[] | null;
  is_global_admin?: boolean;
  shop_id?: string | null;
  user_id?: string | null;
};

// ✅ Compat: accepte 0 ou 1 argument
export async function getDashboardAccess(_userId?: string): Promise<DashboardAccess | null> {
  try {
    // En client, on peut appeler en relatif.
    // En server (si jamais), on force un absolute URL.
    const baseUrl =
      typeof window === "undefined"
        ? process.env.NEXT_PUBLIC_SITE_URL ||
          process.env.NEXT_PUBLIC_LUMIN_URL ||
          "http://localhost:3000"
        : "";

    const res = await fetch(`${baseUrl}/api/dashboard/my-access`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) return null;

    const json = await res.json().catch(() => null);
    if (!json) return null;

    // selon ton API : { success, access } ou direct access
    const access = (json.access ?? json) as DashboardAccess;

    return access ?? null;
  } catch {
    return null;
  }
}
