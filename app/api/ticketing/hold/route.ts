import { NextRequest, NextResponse } from "next/server";

/**
 * POST   /api/ticketing/hold          -> crée un hold (demo)
 * DELETE /api/ticketing/hold          -> libère un hold (demo)
 *        body JSON: { holdId: string }
 *
 * C'est un mock sûr: en prod, branche ici ton vrai provider de hold.
 */
export async function POST(req: NextRequest) {
  const url = new URL(req.url);
  const isRelease = url.searchParams.get("release") === "1";
  if (isRelease) {
    try {
      const { holdId } = await req.json().catch(() => ({}));
      console.log("🧹 TM HOLD release via POST fallback:", holdId);
      return NextResponse.json({ ok: true, released: true, holdId: holdId || null });
    } catch {
      return NextResponse.json({ ok: false, released: false }, { status: 400 });
    }
  }

  return NextResponse.json({
    holdId: "demo_" + Math.random().toString(36).slice(2),
    expiresAt: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
  });
}

export async function DELETE(req: NextRequest) {
  try {
    const { holdId } = await req.json().catch(() => ({}));
    console.log("🧹 TM HOLD release:", holdId);
    // ici: appeler le provider réel si nécessaire
    return NextResponse.json({ ok: true, released: true, holdId: holdId || null });
  } catch {
    return NextResponse.json({ ok: false, released: false }, { status: 400 });
  }
}
