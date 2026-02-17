// app/api/vercel/logs/route.ts
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  return NextResponse.json(
    { error: "Missing deployment id. Use /api/vercel/logs/:id" },
    { status: 400 }
  );
}
