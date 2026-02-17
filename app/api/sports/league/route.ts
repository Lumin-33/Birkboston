import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const LEAGUE_IDS: Record<string, string> = {
  NBA: "4387",
  "Premier League": "4328",
  "Ligue 1": "4334",
  "La Liga": "4335",
  Bundesliga: "4331",
  "Serie A": "4332",
  MLS: "4346",
  "Ligue des Champions": "4480",
  "Europa League": "4481",
  Euro: "4484",
  "Coupe du Monde": "4429",
};

// ✅ Normalisation des ligues
function normalizeLeague(name: string): string {
  const s = name.toLowerCase();
  if (s.includes("nba")) return "NBA";
  if (s.includes("premier")) return "Premier League";
  if (s.includes("ligue 1")) return "Ligue 1";
  if (s.includes("liga")) return "La Liga";
  if (s.includes("bundes")) return "Bundesliga";
  if (s.includes("serie")) return "Serie A";
  if (s.includes("mls")) return "MLS";
  if (s.includes("champions")) return "Ligue des Champions";
  if (s.includes("europa")) return "Europa League";
  if (s.includes("euro")) return "Euro";
  if (s.includes("monde") || s.includes("fifa")) return "Coupe du Monde";
  return name;
}

// ✅ Normalisation du texte (insensible à la casse et aux accents)
function normalizeText(s: string | null | undefined): string {
  if (!s) return "";
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const CACHE_HOURS = 6;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const leagueRaw = searchParams.get("league") || "";
    const league = normalizeLeague(leagueRaw);
    const leagueId = LEAGUE_IDS[league];

    if (!leagueId) {
      return NextResponse.json({ error: "Ligue inconnue", league }, { status: 400 });
    }

    const now = new Date();
    const cacheLimit = new Date(now.getTime() - CACHE_HOURS * 60 * 60 * 1000);

    // 1️⃣ Lecture du cache Supabase
    const { data: cacheData } = await supabase
      .from("api_cache")
      .select("data, updated_at")
      .eq("endpoint", "sports_league")
      .eq("key", league)
      .maybeSingle();

    let events: any[] = [];

    if (cacheData && new Date(cacheData.updated_at) > cacheLimit) {
      events = cacheData.data.events || [];
      console.log(`✅ Cache utilisé pour ${league}`);
    } else {
      // 2️⃣ Appel de l'API TheSportsDB
      const apiKey = process.env.NEXT_PUBLIC_THESPORTSDB_API_KEY || "1";
      const url = `https://www.thesportsdb.com/api/v1/json/${apiKey}/eventsnextleague.php?id=${leagueId}`;
      const fetchRes = await fetch(url, { cache: "no-store" });
      if (!fetchRes.ok) throw new Error(`Erreur API TheSportsDB: ${fetchRes.status}`);
      const json = await fetchRes.json();
      events = Array.isArray(json?.events) ? json.events : [];

      // 3️⃣ Mise à jour du cache
      await supabase.from("api_cache").upsert(
        {
          endpoint: "sports_league",
          key: league,
          data: { events },
          updated_at: now.toISOString(),
        },
        { onConflict: "endpoint,key" }
      );
    }

    // 4️⃣ Récupération souple des événements Supabase
    const { data: supaEvents, error: supaErr } = await supabase
      .from("events")
      .select(
        "id, slug, artist, league, sport, event_id_api, is_active, from_price, date_range, category, flags"
      )
      .ilike("category", "%sport%"); // ✅ autorise "SPORT - NBA" ou "Sport"

    if (supaErr) console.error("⚠️ Erreur récupération events Supabase:", supaErr.message);
    console.log(`🟢 ${supaEvents?.length || 0} events Supabase récupérés (tous sports)`);

    // 4b️⃣ Filtrage souple par ligue
    const filteredSupa = (supaEvents || []).filter((ev) => {
      const leagueValue = normalizeText(ev.league || ev.flags?.league || "");
      return leagueValue.includes(normalizeText(league));
    });
    console.log(`🟣 ${filteredSupa.length} events Supabase correspondant à la ligue ${league}`);

    // 5️⃣ Fusion des données API ↔ Supabase
    const merged = events.map((apiEv) => {
      const apiId = Number(apiEv.idEvent); // ✅ conversion
      const match = filteredSupa.find(
        (ev) => Number(ev.event_id_api) === apiId
      );



      if (match) {
        console.log("✅ MATCH trouvé :", {
          apiEvent: apiEv.strEvent,
          supaArtist: match.artist,
          slug: match.slug,
          idApi: apiEv.idEvent,
          event_id_api: match.event_id_api,
          league: match.league,
        });
      } else {
        console.log("❌ Aucun match pour :", apiEv.strEvent, apiEv.idEvent );
      }

      return {
        ...apiEv,
        _supa: match || null,
      };
    });

    console.log(`🔗 ${merged.length} événements fusionnés pour ${league}`);

    return NextResponse.json({
      cached: !!cacheData,
      events: merged,
    });
  } catch (err: any) {
    console.error("❌ API /sports/league failed:", err);
    return NextResponse.json(
      { error: err.message || "Erreur serveur" },
      { status: 500 }
    );
  }
}
