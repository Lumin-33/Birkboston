import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

// On retourne la liste des catégories (parentes ou toutes selon besoin)
export async function GET(req: NextRequest) {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .order("name", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data || []);
}
