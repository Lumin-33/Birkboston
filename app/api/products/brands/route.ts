import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function GET(req: NextRequest) {
  const { data, error } = await publicSupabase
    .from("products")
    .select("brand")
    .not("brand", "is", null);
  if (error) return NextResponse.json({ brands: [] }, { status: 200 });
  const unique = [...new Set((data || []).map(r => r.brand).filter(Boolean))];
  return NextResponse.json({ brands: unique }, { status: 200 });
}
