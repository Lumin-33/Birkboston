// lib/sportsdb.ts
// Thin client for TheSportsDB to retrieve team IDs and upcoming events

export type SportsDbTeam = {
  idTeam: string;
  strTeam: string;
  strLeague?: string;
  strSport?: string;
  strTeamBadge?: string;
};

export type SportsDbEvent = {
  idEvent: string;
  strEvent: string;
  dateEvent?: string; // YYYY-MM-DD
  strTime?: string; // HH:MM:SS
  strTimestamp?: string; // ISO
  strVenue?: string;
  strHomeTeam?: string;
  strAwayTeam?: string;
  strThumb?: string;
};

export type NbaEvent = {
  id: string;
  dateISO: string | null;
  teamHome: string;
  teamAway: string;
  venue?: string | null;
  image?: string | null;
  status: "available" | "soon";
};

// Use v1 endpoint and API key from env
const THESPORTSDB_API_KEY = process.env.NEXT_PUBLIC_THESPORTSDB_API_KEY || "";
const BASE = `https://www.thesportsdb.com/api/v1/json/${THESPORTSDB_API_KEY}`;

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function findTeamIdByName(name: string): Promise<string | null> {
  const q = encodeURIComponent(name);
  const url = `${BASE}/searchteams.php?t=${q}`;
  const json = await fetchJson<{ teams?: SportsDbTeam[] | null }>(url);
  const team = Array.isArray(json?.teams) ? json!.teams![0] : null;
  return team?.idTeam || null;
}

export async function fetchUpcomingEventsByTeamId(teamId: string): Promise<SportsDbEvent[]> {
  const url = `${BASE}/eventsnext.php?id=${encodeURIComponent(teamId)}`;
  const json = await fetchJson<{ events?: SportsDbEvent[] | null }>(url);
  return Array.isArray(json?.events) ? json!.events! : [];
}

export function toNbaEvent(e: SportsDbEvent, availabilityThresholdDays = 21): NbaEvent {
  // Date resolution priority: strTimestamp (ISO) > dateEvent + strTime > dateEvent
  let iso: string | null = null;
  if (e.strTimestamp) iso = e.strTimestamp;
  else if (e.dateEvent && e.strTime) iso = `${e.dateEvent}T${e.strTime}`;
  else if (e.dateEvent) iso = `${e.dateEvent}T00:00:00`;

  // Availability rule: if the event is within `availabilityThresholdDays` from now -> available, else soon
  let status: "available" | "soon" = "soon";
  if (iso) {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = d.getTime() - now.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    status = diffDays <= availabilityThresholdDays ? "available" : "soon";
  }

  return {
    id: e.idEvent,
    dateISO: iso,
    teamHome: e.strHomeTeam || "",
    teamAway: e.strAwayTeam || "",
    venue: e.strVenue || null,
    image: e.strThumb || null,
    status,
  };
}

export async function fetchNbaEventsForTeams(teamNames: string[], availabilityThresholdDays = 21): Promise<NbaEvent[]> {
  const results: NbaEvent[] = [];
  for (const name of teamNames) {
    const id = await findTeamIdByName(name);
    if (!id) continue;
    const upcoming = await fetchUpcomingEventsByTeamId(id);
    for (const evt of upcoming) {
      results.push(toNbaEvent(evt, availabilityThresholdDays));
    }
  }
  // Deduplicate by id and sort by date
  const map = new Map<string, NbaEvent>();
  for (const e of results) map.set(e.id, e);
  const arr = Array.from(map.values());
  arr.sort((a, b) => (a.dateISO || "").localeCompare(b.dateISO || ""));
  return arr;
}
