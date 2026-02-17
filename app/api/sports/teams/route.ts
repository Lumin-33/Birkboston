import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const CACHE_HOURS = 6;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("id") || "";
    if (!teamId) {
      return NextResponse.json({ error: "Paramètre 'id' requis (Team ID)" }, { status: 400 });
    }

    const now = new Date();
    const cacheLimit = new Date(now.getTime() - CACHE_HOURS * 60 * 60 * 1000);

    // Vérifier le cache Supabase
    const { data: cacheData, error: cacheError } = await supabase
      .from("api_cache")
      .select("data, updated_at")
      .eq("endpoint", "sports_team")
      .eq("key", teamId)
      .maybeSingle();

    if (cacheError) console.warn("⚠️ Erreur lecture cache:", cacheError.message);

    if (cacheData && new Date(cacheData.updated_at) > cacheLimit) {
      return NextResponse.json({ cached: true, events: cacheData.data.events || [] });
    }

    // Appel API TheSportsDB
  const apiKey = process.env.NEXT_PUBLIC_THESPORTSDB_API_KEY || "";
  const url = `https://www.thesportsdb.com/api/v1/json/${apiKey}/eventsnext.php?id=${teamId}`;
    const apiRes = await fetch(url, { cache: "no-store" });
    if (!apiRes.ok) {
      throw new Error(`Erreur API TheSportsDB (${apiRes.status})`);
    }

    const json = await apiRes.json();
    const events = Array.isArray(json?.events) ? json.events : [];

    // Stockage en cache Supabase
    const payload = {
      endpoint: "sports_team",
      key: teamId,
      data: { events },
      updated_at: now.toISOString(),
    };

    const { error: upsertError } = await supabase
      .from("api_cache")
      .upsert(payload, { onConflict: "endpoint,key" });

    if (upsertError) console.warn("⚠️ Erreur cache update:", upsertError.message);

    return NextResponse.json({ cached: false, events });
  } catch (err: any) {
    console.error("❌ API /sports/team failed:", err);
    return NextResponse.json({ error: err.message || "Erreur serveur" }, { status: 500 });
  }
}
