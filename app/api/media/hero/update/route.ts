import { NextRequest, NextResponse } from "next/server";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type UpdateRow = { id: string; position?: number | null; object_position?: string | null };

export async function POST(req: NextRequest) {
  const supabase =  await getRouteSupabaseClient();
  const body = await req.json().catch(() => ({}));
  const shop_id: string | undefined = body?.shop_id || body?.shopId;
  const updates: UpdateRow[] = Array.isArray(body?.updates) ? body.updates : [];

  if (!shop_id) return NextResponse.json({ error: "shop_id requis" }, { status: 400 });
  if (!updates.length) return NextResponse.json({ error: "updates vide" }, { status: 400 });

  // on sécurise: on met à jour uniquement les lignes de ce shop et is_hero=true
  const tasks = updates.map((u) =>
    supabase
      .from("media_assets")
      .update({ position: u.position ?? null, object_position: u.object_position ?? null, updated_at: new Date().toISOString() })
      .eq("id", u.id)
      .eq("shop_id", shop_id)
      .eq("is_hero", true)
  );

  const results = await Promise.all(tasks);
  const error = results.find((r) => r.error)?.error;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ success: true, count: results.length });
}
