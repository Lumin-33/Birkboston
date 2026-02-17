//app/api/promo/validate/route.ts
import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";

export async function POST(req: NextRequest) {
  try {
    let code = null, cartTotal = null;
    try {
      const body = await req.json();
      code = body.code;
      cartTotal = body.cartTotal;
    } catch (e) {
      // Body vide ou non JSON
      return NextResponse.json({ valid: false, error: "Requête mal formée ou vide." }, { status: 400 });
    }

    if (!code) return NextResponse.json({ valid: false, error: "Aucun code fourni." }, { status: 400 });

    // Cherche le code promo actif et valide
    const { data, error } = await supabase
      .from("promo_codes")
      .select("*")
      .eq("code", code.trim().toUpperCase())
      .eq("active", true)
      .single();

    if (error || !data) {
      return NextResponse.json({ valid: false, error: "Code promo invalide ou expiré." }, { status: 404 });
    }

    // Check période de validité
    const now = new Date();
    if (data.valid_from && new Date(data.valid_from) > now)
      return NextResponse.json({ valid: false, error: "Code non encore actif." }, { status: 400 });
    if (data.valid_until && new Date(data.valid_until) < now)
      return NextResponse.json({ valid: false, error: "Code expiré." }, { status: 400 });

    // Vérifie le minimum de panier
    if (data.min_cart_amount && Number(cartTotal) < Number(data.min_cart_amount))
      return NextResponse.json({ valid: false, error: `Montant minimum de ${data.min_cart_amount} € requis.` }, { status: 400 });

    // Vérifie le nombre d'utilisations
    if (data.usage_limit && data.times_used >= data.usage_limit)
      return NextResponse.json({ valid: false, error: "Ce code n'est plus disponible." }, { status: 400 });

    // Tout est ok
    return NextResponse.json({ valid: true, promo: data });
  } catch (e: any) {
    // N'importe quelle erreur non prévue
    return NextResponse.json({ valid: false, error: "Erreur interne, réessaie plus tard." }, { status: 500 });
  }
}
