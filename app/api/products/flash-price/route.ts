//app/api/products/flash-price/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function PATCH(req: NextRequest) {
  const { percent, shop_id, enable, flash_ends_at } = await req.json();
  // enable = true/false ; flash_ends_at = string ou null

  // Récupère tous les produits (d'une boutique ou tous)
  let query = supabase.from("products").select("id,supplier_price,price,shop_id");
  if (shop_id) query = query.eq("shop_id", shop_id);
  const { data: products, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  for (const prod of products) {
    if (enable) {
      // Calcule le prix flash à partir du prix fournisseur ou prix public
      const flash = Math.round(prod.supplier_price * (1 + percent / 100));
      await supabase.from("products").update({
        price_flash: flash,
        flash_ends_at: flash_ends_at || null,
      }).eq("id", prod.id);
    } else {
      // Désactive le flash
      await supabase.from("products").update({
        price_flash: null,
        flash_ends_at: null,
      }).eq("id", prod.id);
    }
  }
  return NextResponse.json({ success: true, updated: products.length });
}
