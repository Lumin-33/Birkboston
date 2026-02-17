// app/api/cities/route.ts
import { NextResponse } from "next/server";
import { canonicalizeCity, cleanCityField, normKey, slugifyCity } from "@/lib/city-normalize";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs"; // edge ok aussi si votre DB est accessible
export const revalidate = 300;    // 5 minutes (ISR côté file)

function getSb() {
  // Service Role conseillé pour agréger si RLS stricte (serveur uniquement)
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY!;
  return createClient(url, key);
}

export async function GET() {
  try {
    const sb = getSb();
    // On ne rapatrie que le champ "city" des événements actifs
    const { data, error } = await sb
      .from("events")
      .select("city,is_active")
      .eq("is_active", true);

    if (error) throw error;

    const map = new Map<string, { label: string; count: number }>();

    for (const row of data || []) {
      const raw = cleanCityField(String(row.city || ""));
      if (!raw) continue;
      const label = canonicalizeCity(raw);
      const key = normKey(label);
      const curr = map.get(key) || { label, count: 0 };
      curr.count += 1;
      map.set(key, curr);
    }

    const list = Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .map((x) => ({ label: x.label, slug: slugifyCity(x.label), count: x.count }));

    const res = NextResponse.json({ cities: list, total: list.length });
    res.headers.set("Cache-Control", "s-maxage=300, stale-while-revalidate=60");
    return res;
  } catch (e) {
    // fallback soft
    return NextResponse.json({ cities: [], total: 0 });
  }
}
