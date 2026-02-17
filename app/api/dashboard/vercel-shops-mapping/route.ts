// app/api/dashboard/vercel-shops-mapping/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

// Récupérer les projets Vercel (depuis app/api/vercel/projects)
async function getVercelProjects() {
  try {
    const token = process.env.VERCEL_TOKEN;
    if (!token) return [];

    const res = await fetch("https://api.vercel.com/v9/projects", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.projects) ? data.projects : Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Erreur récupération projets Vercel:", error);
    return [];
  }
}

export async function GET(req: NextRequest) {
  try {
    const _supabase = await getSupabaseClient();
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    // Vérifier l'authentification
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    console.log('🔐 Auth check - User:', user?.id, 'Error:', userErr?.message);
    
    if (userErr || !user?.id) {
      console.error('❌ Unauthorized - no user:', userErr?.message);
      return NextResponse.json({ error: "Unauthorized - no user session" }, { status: 401 });
    }

    // Récupérer tous les shops
    const { data: shops, error: shopsErr } = await supabase
      .from("shops")
      .select("id, name, vercel_project_id");

    console.log('🏪 Shops fetched:', shops?.length, 'Error:', shopsErr?.message);

    if (shopsErr) {
      console.error("Error fetching shops:", shopsErr);
      return NextResponse.json({ error: `Failed to fetch shops: ${shopsErr.message}` }, { status: 500 });
    }

    // Récupérer les projets Vercel
    const vercelProjects = await getVercelProjects();
    console.log('🔧 Vercel projects fetched:', vercelProjects.length);

    return NextResponse.json({
      shops: shops || [],
      vercelProjects: vercelProjects.map((p: any) => ({ id: p.id, name: p.name })) || [],
    });
  } catch (error: any) {
    console.error("❌ Unexpected error:", error);
    return NextResponse.json({ error: `Internal server error: ${error.message}` }, { status: 500 });
  }
}

// Mettre à jour le mapping d'un shop avec un projet Vercel
export async function POST(req: NextRequest) {
  try {
    const _supabase = await getSupabaseClient();
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    // Vérifier l'authentification
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { shopId, vercelProjectId } = body;

    if (!shopId || !vercelProjectId) {
      return NextResponse.json(
        { error: "Missing shopId or vercelProjectId" },
        { status: 400 }
      );
    }

    // Mettre à jour le shop avec le vercel_project_id
    const { data: updated, error: updateErr } = await (supabase as SupabaseClient<any>)
      .from("shops" as any)
      .update({ vercel_project_id: vercelProjectId } as any)
      .eq("id", shopId)
      .select("id, name, vercel_project_id");

    if (updateErr) {
      console.error("Error updating shop:", updateErr);
      return NextResponse.json({ error: "Failed to update shop" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      shop: updated?.[0],
    });
  } catch (error: any) {
    console.error("Unexpected error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
