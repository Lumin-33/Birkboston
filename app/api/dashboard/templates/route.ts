// app/api/dashboard/templates/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import { discoverTemplates, TemplateMeta } from "@/lib/templates/discover-templates";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

// -------- GET /api/dashboard/templates --------
export async function GET(_req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const { data, error } = await (supabase as any)
    .from("templates" as any)
    .select("*")
    .eq("is_active", true)
    .order("name", { ascending: true });

  let fsTemplates: TemplateMeta[] = [];
  try {
    fsTemplates = discoverTemplates();
  } catch {
    fsTemplates = [];
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ dbTemplates: data, fsTemplates }, { status: 200 });
}

// -------- POST /api/dashboard/templates --------
export async function POST(req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const body = await req.json();

  if (!body.slug || !body.name || !body.preview) {
    return NextResponse.json(
      { error: "slug, name et preview sont requis" },
      { status: 400 }
    );
  }

  const template = {
    slug: body.slug,
    name: body.name,
    description: body.description ?? "",
    preview: body.preview,
    preview_mobile: body.preview_mobile ?? "",
    default_colors: body.default_colors ?? {},
    default_fonts: body.default_fonts ?? {},
    default_components: body.default_components ?? [],
    gsap_presets: body.gsap_presets ?? {},
    default_layout: body.default_layout ?? "",
    show_branding: typeof body.show_branding === "boolean" ? body.show_branding : true,
    options: body.options ?? {},
    tags: body.tags ?? [],
    seo_defaults: body.seo_defaults ?? {},
    version: body.version ?? 1,
    is_active: typeof body.is_active === "boolean" ? body.is_active : true,
    created_by: body.created_by ?? null,
  };

  const { data, error } = await (supabase as any)
    .from("templates" as any)
    .insert([template] as any)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ template: data }, { status: 201 });
}

// -------- PUT /api/dashboard/templates --------
export async function PUT(req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const body = await req.json();

  if (!body.id && !body.slug) {
    return NextResponse.json(
      { error: "id ou slug requis pour update" },
      { status: 400 }
    );
  }

  // Typage souple puis cast sur le builder (évite “any is not assignable to never”)
  const updateFields: Record<string, unknown> = Object.fromEntries(
    Object.entries(body).filter(([, v]) => v !== undefined && v !== null)
  );

  let qb: any = (supabase as any).from("templates" as any).update(updateFields as any);
  qb = body.id ? qb.eq("id", body.id) : qb.eq("slug", body.slug);

  const { data, error } = await qb.select("*").single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ template: data }, { status: 200 });
}

// -------- DELETE /api/dashboard/templates --------
export async function DELETE(req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const body = await req.json();

  if (!body.id && !body.slug) {
    return NextResponse.json(
      { error: "id ou slug requis pour suppression" },
      { status: 400 }
    );
  }

  let qb: any = (supabase as any).from("templates" as any).delete();
  qb = body.id ? qb.eq("id", body.id) : qb.eq("slug", body.slug);

  const { error } = await qb;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true }, { status: 200 });
}
