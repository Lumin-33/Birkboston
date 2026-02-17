// app/api/dashboard/shops/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  // Client retypé pour éviter les `never`
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  try {
    const body = await req.json();
    const {
      name,
      slug,
      template = "default",
      theme_config = {},
      settings = {},
      payment_provider,
    } = body ?? {};

    if (!name || !slug || !payment_provider) {
      return NextResponse.json(
        { error: "Missing required fields: name, slug or payment_provider" },
        { status: 400 }
      );
    }

    // 1) User connecté
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();
    if (userErr || !user?.id || !user.email) {
      return NextResponse.json(
        { error: "Unable to identify user from session" },
        { status: 401 }
      );
    }

    // 2) Supplier existant (par email) — cast local pour éviter 'never'
    const { data: supplierRow, error: supFetchErr } = await supabase
      .from("suppliers" as any)
      .select("id")
      .eq("email", user.email)
      .maybeSingle();

    if (supFetchErr) {
      console.error("Erreur lecture suppliers:", supFetchErr);
      return NextResponse.json({ error: supFetchErr.message }, { status: 500 });
    }

    // On ne manipule qu’un supplierId (évite d’accéder à .id sur un type ambigu)
    let supplierId: string | null =
      (supplierRow as { id?: string } | null)?.id ?? null;

    // 3) Création supplier si absent — fournir toutes les colonnes requises
    if (!supplierId) {
      const supplierInsert: Database["public"]["Tables"]["suppliers"]["Insert"] = {
        name: String(name),
        email: user.email,
        phone: null,
        address: null,
        created_at: null,
        updated_at: null,
      };

      const { data: newSup, error: supCreateErr } = await supabase
        .from("suppliers" as any)
        .insert([supplierInsert] as any)
        .select("id")
        .single();

      const newSupplierId = (newSup as { id?: string } | null)?.id ?? null;
      if (supCreateErr || !newSupplierId) {
        console.error("Erreur création supplier:", supCreateErr);
        return NextResponse.json(
          { error: supCreateErr?.message || "Supplier creation failed" },
          { status: 500 }
        );
      }
      supplierId = newSupplierId;
    }

    // 4) Domaine par défaut
    const custom_domain = `${slug}.yourdomain.com`;

    // 5) Theme config normalisé (type JSON attendu)
    const themeConfig =
      ({
        template: (theme_config as any)?.template || template,
        colors:
          (theme_config as any)?.colors ??
          { primary: "#232526", secondary: "#d4af37" },
        components: Array.isArray((theme_config as any)?.components)
          ? (theme_config as any).components
          : [],
      } as Database["public"]["Tables"]["shops"]["Insert"]["theme_config"]);

    // 6) Insertion du shop — cast local à l’insert pour neutraliser l’overload strict
    const shopInsert: Database["public"]["Tables"]["shops"]["Insert"] = {
      name: String(name),
      slug: String(slug),
      supplier_id: String(supplierId),
      custom_domain: String(custom_domain),
      template: String(template),
      payment_provider: String(payment_provider),
      theme_config: themeConfig,
      settings:
        (settings ?? {}) as Database["public"]["Tables"]["shops"]["Insert"]["settings"],
      updated_at: new Date().toISOString(),
    };

    const { data: shop, error: shopErr } = await supabase
      .from("shops" as any)
      .insert([shopInsert] as any)
      .select()
      .single();

    if (shopErr) {
      console.error("Erreur insertion shop:", shopErr);
      return NextResponse.json({ error: shopErr.message }, { status: 500 });
    }

    return NextResponse.json({ shop }, { status: 201 });
  } catch (err: any) {
    console.error("Erreur générale:", err);
    return NextResponse.json(
      { error: err?.message || "Unknown error" },
      { status: 500 }
    );
  }
}
