// app/api/nba/events/route.ts
import { NextResponse } from "next/server";
import { NBA_TEAMS_DEFAULT } from "@/lib/nbaTeams";
import { fetchNbaEventsForTeams } from "@/lib/sportsdb";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamsParam = searchParams.get("teams");
    const daysParam = searchParams.get("thresholdDays");
    const teams = teamsParam
      ? teamsParam.split(",").map((s) => s.trim()).filter(Boolean)
      : NBA_TEAMS_DEFAULT;
    const thresholdDays = daysParam ? Math.max(1, Number(daysParam) || 21) : 21;

    const events = await fetchNbaEventsForTeams(teams, thresholdDays);

    return NextResponse.json({ success: true, count: events.length, items: events });
  } catch (e) {
    console.error("/api/nba/events failed", e);
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}
