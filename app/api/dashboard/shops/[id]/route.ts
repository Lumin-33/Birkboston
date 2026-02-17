// app/api/dashboard/shops/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

// Types sûrs depuis Database
type ShopsTable = Database["public"]["Tables"]["shops"];
type ShopsUpdate = ShopsTable["Update"]; // <- c’est le type attendu par .update()

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  // ⚠️ Si ton helper n’est pas générique, on retype ici
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const body = await req.json();
  const { id } = await ctx.params;

  const {
    name,
    custom_domain,
    payment_provider,
    theme_config,
    settings,
  } = body ?? {};

  if (!id || !name || !custom_domain || !payment_provider) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // On remonte aussi le logo en colonne historique
  const logoUrl: string | null = settings?.navbar?.logoUrl ?? null;

  // ✅ Construit le payload avec le type d’update exact
  const updatePayload: ShopsUpdate = {
    name: String(name),
    custom_domain: String(custom_domain),
    payment_provider: String(payment_provider) as ShopsUpdate extends {
      payment_provider?: infer P;
    }
      ? P
      : string,
    theme_config: (theme_config ?? null) as ShopsUpdate extends { theme_config?: infer T }
      ? T
      : unknown,
    settings: (settings ?? null) as ShopsUpdate extends { settings?: infer S }
      ? S
      : unknown,
    logo_url: logoUrl as ShopsUpdate extends { logo_url?: infer L } ? L : string | null,
    // timestamp → string côté types générés
    updated_at: new Date().toISOString() as ShopsUpdate extends { updated_at?: infer U }
      ? U
      : string,
  };

  // 🛠 Si ton client n’est pas correctement générique, ce cast .from(...) évite les 'never'
  const { data, error } = await (supabase.from("shops") as any)
    .update(updatePayload as any)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ shop: data }, { status: 200 });
}
