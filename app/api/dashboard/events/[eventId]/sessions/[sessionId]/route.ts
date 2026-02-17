// app/api/dashboard/events/[eventId]/sessions/[sessionId]/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

/** Client 'souple' pour éviter les inférences 'never' sur des tables non typées */
function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient<any>(url, key, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "events-session-api" } },

  });
}

/** Corps attendu et patch partiel autorisé */
type PatchBody = Partial<{
  starts_at: string | null;
  starts_at_label: string | null;
  seatmap_url: string | null;
  categories: any[];             // JSON legacy
  is_active: boolean;

}>;

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ eventId: string; sessionId: string }> }
) {
  const { eventId, sessionId } = await ctx.params;

  const supabase = supabaseAdmin();
  const body = (await req.json().catch(() => ({}))) as PatchBody;

  const patch: PatchBody = {};
  if ("starts_at" in body) patch.starts_at = body.starts_at ?? null;
  if ("starts_at_label" in body) patch.starts_at_label = body.starts_at_label ?? null;
  if ("seatmap_url" in body) patch.seatmap_url = body.seatmap_url ?? null;
  if ("categories" in body && Array.isArray(body.categories)) patch.categories = body.categories;
  if ("is_active" in body) patch.is_active = !!body.is_active;

  const { data, error } = await supabase
    .from("event_sessions" as any)
    .update(patch as any)
    .eq("id", sessionId)
    .eq("event_id", eventId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  // 🔥 Invalidation du cache sessions
  try {
    const m: Map<string, any> | undefined = (globalThis as any).__sessionsCache;
    m?.delete(eventId);
  } catch { }

  return NextResponse.json(data);
}

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ eventId: string; sessionId: string }> }
) {
  const { eventId, sessionId } = await ctx.params;
  const supabase = supabaseAdmin();

  const { error } = await supabase
    .from("event_sessions" as any)
    .delete()
    .eq("id", sessionId)
    .eq("event_id", eventId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return new NextResponse(null, { status: 204 });
}
