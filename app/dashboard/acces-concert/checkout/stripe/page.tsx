import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams(
    Object.fromEntries(
      Object.entries(sp).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v ?? ""])
    )
  ).toString();

  // essaie de lire la locale depuis le cookie NextIntl, sinon "fr"
  const locale =
    (await cookies()).get("NEXT_LOCALE")?.value?.split("-")[0] || "fr";

  redirect(`/${locale}/freshmode/checkout/stripe${qs ? `?${qs}` : ""}`);
}
