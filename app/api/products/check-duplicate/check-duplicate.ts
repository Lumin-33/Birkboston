import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";


const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);


export async function POST(req: NextRequest) {
  try {
    const { name, slug, shop_id } = await req.json();

    if (!name || !slug || !shop_id) {
      return NextResponse.json({ error: "Champs manquants." }, { status: 400 });
    }

    // Basic input validation to avoid PostgREST grammar injection
    const sanitize = (s: string) => s.trim().slice(0, 128);
    const escLike = (v: string) => `%${v.replace(/[\\%_(),]/g, (m) => `\\${m}`)}%`;

    const n = sanitize(name);
    const sl = sanitize(slug);

    // Run two parameterized ilike queries and merge results client-side to avoid building an .or(...) string
    const { data: dataByName, error: errName } = await supabase
      .from("products")
      .select("id, name, slug, shop_id")
      .ilike("name", escLike(n))
      .eq("shop_id", shop_id);

    const { data: dataBySlug, error: errSlug } = await supabase
      .from("products")
      .select("id, name, slug, shop_id")
      .ilike("slug", escLike(sl))
      .eq("shop_id", shop_id);

    if (errName || errSlug) {
      const e = errName || errSlug;
      return NextResponse.json({ error: e?.message || "Erreur base" }, { status: 500 });
    }

    const merged = [...(dataByName || []), ...(dataBySlug || [])];
    // Deduplicate by id
    const map = new Map();
    for (const p of merged) map.set(p.id, p);
    const data = Array.from(map.values());

    // Filtre encore côté JS pour vraiment exclure les variantes trop proches
    const duplicates = (data || []).filter(
      p =>
        p.name.trim().toLowerCase() === name.trim().toLowerCase() ||
        p.slug.trim().toLowerCase() === slug.trim().toLowerCase()
    );

    return NextResponse.json({ duplicates });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Erreur inconnue" }, { status: 500 });
  }
}
