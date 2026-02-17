import { NextResponse } from "next/server";

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await ctx.params;

  try {
    const m: Map<string, any> | undefined =
      (globalThis as any).__sessionsCache;
    m?.delete(eventId);

    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: String(e) }, { status: 500 });
  }
}
