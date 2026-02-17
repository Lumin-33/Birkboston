// app/api/dashboard/events/[eventId]/sessions/[sessionId]/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server-client";

export const dynamic = "force-dynamic";

export async function DELETE(
  _req: Request,
  ctx: { params: Promise<{ eventId: string; sessionId: string }> }
) {
  // ✅ Next 15: on attend params
  const { eventId, sessionId } = await ctx.params;

  // ✅ createClient() renvoie une Promise -> on attend
  const supabase = await createClient();

  const { error } = await supabase
    .from("event_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("event_id", eventId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 204 = No Content
  return new NextResponse(null, { status: 204 });
}
