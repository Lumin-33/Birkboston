//app/api/cron/expire-flash-prices/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  const now = new Date().toISOString();

  const { data: expired, error } = await supabase
    .from("products")
    .select("id")
    .lt("flash_ends_at", now)
    .not("price_flash", "is", null);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (expired.length === 0) {
    return NextResponse.json({ message: "Aucun produit à mettre à jour." });
  }

  const ids = expired.map(p => p.id);
  const { error: updateError } = await supabase
    .from("products")
    .update({
      price_flash: null,
      flash_ends_at: null,
    })
    .in("id", ids);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({
    message: `Mise à jour effectuée sur ${ids.length} produits.`,
  });
}
