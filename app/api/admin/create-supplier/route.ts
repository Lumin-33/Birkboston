// app/api/admin/create-supplier/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { randomBytes } from "crypto";
import type { Database, SupplierInsert, ShopInsert } from "@/types/supabase.types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim();
    const password = typeof body?.password === "string" ? body.password : undefined;

    if (!name || !email) {
      return NextResponse.json({ error: "Nom et email requis" }, { status: 400 });
    }

    const supabase = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Génération d’un mot de passe si non fourni
    const genPwd = () => randomBytes(5).toString("hex");
    const realPassword = password || genPwd();

    // 1) Création auth (rôle supplier en metadata)
    const { data: userRes, error: userErr } = await supabase.auth.admin.createUser({
      email,
      password: realPassword,
      user_metadata: { role: "supplier", name },
      email_confirm: true,
    });
    if (userErr || !userRes?.user?.id) {
      return NextResponse.json(
        { error: "Erreur création utilisateur: " + (userErr?.message ?? "Unknown") },
        { status: 500 }
      );
    }

    // 2) Insert supplier (on cast la table en any pour éviter 'never')
    const supplierPayload: Partial<SupplierInsert> = {
      name,
      email,
      // si ton schéma a d'autres colonnes non-null, ajoute-les ici
    };

    const { data: supplierRow, error: supplierErr } = await supabase
      .from("suppliers" as any)
      .insert(supplierPayload as any)
      .select("id")
      .single();

    if (supplierErr) {
      return NextResponse.json(
        { error: "Erreur création supplier: " + supplierErr.message },
        { status: 500 }
      );
    }

    const supplierId: string | undefined = (supplierRow as { id?: string } | null)?.id;
    if (!supplierId) {
      return NextResponse.json({ error: "Supplier ID manquant après création" }, { status: 500 });
    }

    // 3) Création d’une boutique par défaut
    const shopSlug = ("shop-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-")).replace(/^-|-$/g, "");
    const shopDomain = `${shopSlug}.glmarketplace.net`;

    const shopPayload: Partial<ShopInsert> = {
      name: `Boutique de ${name}`,
      slug: shopSlug,
      custom_domain: shopDomain,
      supplier_id: supplierId,
      // valeurs par défaut tolérantes si certaines colonnes sont requises
      template: "solena",
      theme_config: { template: "solena" } as any,
      settings: {} as any,
      payment_provider: "stripe",
      is_active: true,
    };

    const { data: shopRow, error: shopErr } = await supabase
      .from("shops" as any)
      .insert(shopPayload as any)
      .select("*")
      .single();

    if (shopErr) {
      return NextResponse.json(
        { error: "Erreur création boutique: " + shopErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      supplier: { id: supplierId, name, email },
      shop: shopRow,
      password: realPassword, // à communiquer au fournisseur
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Internal error" }, { status: 500 });
  }
}
