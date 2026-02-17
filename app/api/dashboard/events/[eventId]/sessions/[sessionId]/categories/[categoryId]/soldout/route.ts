// app/api/dashboard/events/[eventId]/sessions/[sessionId]/categories/[categoryId]/soldout/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, {
    auth: { persistSession: false },
    global: { headers: { "X-Client-Info": "sessions-cats-soldout-api" } },
  });
}

const Body = z.object({
  is_sold_out: z.boolean(),
  sold_out_message: z.string().max(1000).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ eventId: string; sessionId: string; categoryId: string }> }
) {
  try {
    const { eventId, sessionId, categoryId } = await ctx.params;

    const body = Body.parse(await req.json());

    const sb = supabaseAdmin();

    // Charger la session
    const { data: session, error } = await sb
      .from("event_sessions")
      .select("id, event_id, categories")
      .eq("id", sessionId)
      .eq("event_id", eventId)
      .single();

    if (error || !session) {
      return NextResponse.json(
        { ok: false, error: error?.message || "Session not found" },
        { status: 404 }
      );
    }

    const cats = Array.isArray(session.categories)
      ? session.categories
      : [];

    let found = false;

    const updatedCats = cats.map((c: any) => {
      if (String(c.id) === String(categoryId)) {
        found = true;
        return {
          ...c,
          is_sold_out: body.is_sold_out,
          sold_out_message: body.sold_out_message ?? null,
        };
      }
      return { ...c };
    });

    if (!found) {
      return NextResponse.json(
        { ok: false, error: "Category not found in session" },
        { status: 404 }
      );
    }

    // Mise à jour base
    const { data: updated, error: upErr } = await sb
      .from("event_sessions")
      .update({ categories: updatedCats })
      .eq("id", sessionId)
      .select("id, event_id, categories")
      .single();

    if (upErr) {
      return NextResponse.json(
        { ok: false, error: upErr.message },
        { status: 400 }
      );
    }

    // Invalidation du cache session
    try {
      const cache = (globalThis as any).__sessionsCache;
      if (cache?.delete) cache.delete(eventId);
    } catch {}

    return NextResponse.json({
      ok: true,
      event_id: updated.event_id,
      session_id: updated.id,
      categories: updated.categories,
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }
}
