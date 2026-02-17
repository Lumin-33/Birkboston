// app/api/dashboard/available-templates/route.ts
import { NextResponse } from "next/server";
import { getAvailableTemplates } from "@/lib/templates/listTemplates";

// on s'assure d'être en Node (fs) et pas Edge
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const templates = getAvailableTemplates();
  return NextResponse.json({ templates });
}
