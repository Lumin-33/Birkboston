// app/api/restore-cart/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";

const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

type LeadPick = {
  products: unknown;
  status: string | null;
  promo_code: string | null;
  discount: number | string | null;
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("order");
  if (!orderId) {
    return NextResponse.json(
      { error: "Paramètre `order` manquant" },
      { status: 400 }
    );
  }

  console.log("OrderId:", orderId);

  // ⚠️ Cast local "as any" pour neutraliser les overloads stricts
  const { data: leadRaw, error } = await (supabase as any)
    .from("checkout_leads" as any)
    .select("products,status,promo_code,discount")
    .eq("order_id", orderId)
    .maybeSingle();

  // Retype sûr pour le reste du code
  const lead = (leadRaw ?? null) as LeadPick | null;

  console.log("Lead:", lead);
  console.log("Products type:", lead ? typeof (lead as LeadPick).products : "undefined");

  if (error) {
    console.error("❌ Erreur restore-cart:", error);
    return NextResponse.json({ error: error.message }, { status: 404 });
  }

  const allowedStatuses = ["initiated", "expired", "canceled"];
  if (!lead || !allowedStatuses.includes(String(lead.status || ""))) {
    return NextResponse.json(
      { error: "Panier introuvable ou déjà payé." },
      { status: 404 }
    );
  }

  // Parse products array SAFE (gère string/array/JSONB)
  let products: any[] = [];
  const rawProducts = lead.products;
  if (rawProducts) {
    if (typeof rawProducts === "string") {
      try { products = JSON.parse(rawProducts); } catch { products = []; }
    } else if (Array.isArray(rawProducts)) {
      products = rawProducts;
    } else {
      // jsonb objet (ex: {items:[...]}) -> tente items
      const maybe = rawProducts as any;
      if (Array.isArray(maybe?.items)) products = maybe.items;
    }
  }

  if (!Array.isArray(products) || !products.length) {
    return NextResponse.json({ error: "Panier vide ou expiré." }, { status: 404 });
  }

  // Enrichit chaque produit avec le prix actuel si possible
  const ids = products.map((p: any) => p.product_id || p.id).filter(Boolean);
  let priceMap: Record<string, number> = {};
  if (ids.length > 0) {
    const { data: productsData } = await supabase
      .from("products" as any)
      .select("id,price")
      .in("id", ids as any[]);
    if (productsData) {
      for (const p of productsData as any[]) {
        priceMap[String(p.id)] = Number(p.price) || 0;
      }
    }
  }

  const productsWithPrice = products.map((p: any) => ({
    ...p,
    price:
      typeof p.price === "number"
        ? p.price
        : priceMap[p.product_id] || priceMap[p.id] || 0,
  }));

  const total = productsWithPrice.reduce(
    (sum: number, p: any) => sum + (Number(p.price) || 0) * (Number(p.quantity) || 1),
    0
  );

  console.log("Restored products:", productsWithPrice);

  const discountNum =
    typeof lead.discount === "number"
      ? lead.discount
      : Number(lead.discount ?? 0) || 0;

  return NextResponse.json({
    products: productsWithPrice,
    total,
    promo_code: lead.promo_code || null,
    discount: discountNum,
  });
}
