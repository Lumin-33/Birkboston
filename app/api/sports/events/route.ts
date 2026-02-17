import { NextResponse } from "next/server";

// Endpoint : /api/sports/events?teamId=133604
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamId = (searchParams.get("teamId") || "").trim();
    if (!teamId) return NextResponse.json({ events: [] }, { status: 200 });

    const apiKey = process.env.NEXT_PUBLIC_THESPORTSDB_API_KEY?.trim() || "1";
    const url = `https://www.thesportsdb.com/api/v1/json/${apiKey}/eventsnext.php?id=${encodeURIComponent(teamId)}`;

    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json({ error: `Remote error ${res.status}`, events: [] }, { status: 200 });
    }

    const data = await res.json();
    const events = Array.isArray(data?.events)
      ? data.events.map((e: any) => ({
          idEvent: e.idEvent,
          apiEventId: e.idAPIfootball || e.idEvent,
          strEvent: e.strEvent,
          dateEvent: e.dateEvent,
          strTime: e.strTime,
          strLeague: e.strLeague,
          strSeason: e.strSeason,
          strVenue: e.strVenue,
          strHomeTeam: e.strHomeTeam,
          strAwayTeam: e.strAwayTeam,
          image: e.strThumb || e.strPoster || e.strFanart || e.strBanner || null,
        }))
      : [];

    return NextResponse.json({ events });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "events_proxy_failed", events: [] },
      { status: 200 }
    );
  }
}
