// app/api/dashboard/templates/[slug]/config/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

// GET: Charger la config du template pour une boutique
export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const templateSlug = params.slug;
  const shopId = req.nextUrl.searchParams.get("shop_id");

  if (!shopId) {
    return NextResponse.json(
      { error: "shop_id requis" },
      { status: 400 }
    );
  }

  try {
    // Récupérer la boutique
    const { data: shop, error: shopError } = await supabase
      .from("shops" as any)
      .select("*")
      .eq("id", shopId)
      .single();

    if (shopError || !shop) {
      console.error("Erreur lecture shop:", shopError);
      return NextResponse.json(
        { error: "Boutique introuvable" },
        { status: 404 }
      );
    }

    // Récupérer la config du template (si elle existe)
    const { data: templateConfig } = await supabase
      .from("template_configs" as any)
      .select("*")
      .eq("template_slug", templateSlug)
      .eq("shop_id", shopId)
      .maybeSingle();

    // Récupérer les méthodes de paiement disponibles pour ce template
    const { data: availableMethods } = await supabase
      .from("template_payment_methods" as any)
      .select("*")
      .eq("template_slug", templateSlug)
      .order("position", { ascending: true });

    // Récupérer les méthodes activées pour cette boutique
    const { data: shopMethods } = await supabase
      .from("shop_payment_methods" as any)
      .select(`
        *,
        template_payment_methods:template_payment_method_id (*)
      `)
      .eq("shop_id", shopId)
      .eq("is_enabled", true);

    // Fusionner: construire la liste avec état activé/désactivé
    const enabledMethodIds = new Set(
      (shopMethods || []).map((sm: any) => sm.template_payment_method_id)
    );

    const paymentMethods = (availableMethods || []).map((method: any) => ({
      id: method.id,
      payment_method_id: method.payment_method_id,
      name: method.name,
      description: method.description,
      icon_url: method.icon_url,
      enabled: enabledMethodIds.has(method.id),
      config: method.config || {},
    }));

    return NextResponse.json({
      success: true,
      config: templateConfig || {
        template_slug: templateSlug,
        shop_id: shopId,
        payment_methods: [],
        colors: (shop as any)?.theme_config?.colors || {},
        fonts: (shop as any)?.theme_config?.fonts || {},
      },
      shop,
      paymentMethods,
    });
  } catch (err) {
    console.error("Erreur GET template config:", err);
    return NextResponse.json(
      { error: "Erreur lors du chargement" },
      { status: 500 }
    );
  }
}

// POST: Sauvegarder la config du template
export async function POST(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  const templateSlug = params.slug;
  const shopId = req.nextUrl.searchParams.get("shop_id");
  const body = await req.json();
  const { paymentMethods, colors, fonts, layoutOptions } = body;

  if (!shopId) {
    return NextResponse.json(
      { error: "shop_id requis" },
      { status: 400 }
    );
  }

  try {
    // Récupérer le shop slug
    const { data: shop } = await supabase
      .from("shops" as any)
      .select("slug, theme_config")
      .eq("id", shopId)
      .single();

    if (!shop) {
      return NextResponse.json(
        { error: "Boutique introuvable" },
        { status: 404 }
      );
    }

    const shopData = shop as any;

    // Extraire les IDs des méthodes activées
    const enabledMethodIds = (paymentMethods || [])
      .filter((m: any) => m.enabled)
      .map((m: any) => m.id);

    // Sauvegarder ou mettre à jour la config du template
    const configData = {
      template_slug: templateSlug,
      shop_id: shopId,
      shop_slug: shopData.slug,
      payment_methods: enabledMethodIds,
      colors: colors || {},
      fonts: fonts || {},
      layout_options: layoutOptions || {},
      updated_at: new Date().toISOString(),
    };

    const { data: savedConfig, error: configError } = await supabase
      .from("template_configs" as any)
      .upsert(configData as any, { 
        onConflict: "shop_id,template_slug"
      })
      .select()
      .single();

    if (configError) {
      console.error("Erreur upsert template_configs:", configError);
      return NextResponse.json(
        { error: configError.message },
        { status: 500 }
      );
    }

    // Mettre à jour les méthodes de paiement de la boutique
    // D'abord, désactiver toutes les méthodes existantes
    await (supabase as any)
      .from("shop_payment_methods")
      .update({ is_enabled: false })
      .eq("shop_id", shopId);

    // Ensuite, activer ou insérer les méthodes sélectionnées
    if (enabledMethodIds.length > 0) {
      const methodsToUpsert = enabledMethodIds.map((methodId: string, index: number) => ({
        shop_id: shopId,
        template_payment_method_id: methodId,
        is_enabled: true,
        order_position: index,
        updated_at: new Date().toISOString(),
      }));

      const { error: methodsError } = await (supabase as any)
        .from("shop_payment_methods")
        .upsert(methodsToUpsert, {
          onConflict: "shop_id,template_payment_method_id"
        });

      if (methodsError) {
        console.error("Erreur upsert shop_payment_methods:", methodsError);
      }
    }

    // Mettre à jour le theme_config de la boutique si des couleurs/fonts sont fournies
    if (colors || fonts) {
      const currentThemeConfig = shopData.theme_config || {};
      const updatedThemeConfig = {
        ...currentThemeConfig,
        ...(colors && { colors }),
        ...(fonts && { fonts }),
      };

      await (supabase as any)
        .from("shops")
        .update({ 
          theme_config: updatedThemeConfig,
          updated_at: new Date().toISOString()
        })
        .eq("id", shopId);
    }

    // Logger le changement
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("template_config_logs" as any)
        .insert({
          shop_id: shopId,
          template_slug: templateSlug,
          changed_by: user.id,
          change_type: "payment_methods_update",
          new_value: { paymentMethods, colors, fonts },
        } as any);
    }

    return NextResponse.json({
      success: true,
      config: savedConfig,
      message: "Configuration sauvegardée avec succès",
    });
  } catch (err) {
    console.error("Erreur POST template config:", err);
    return NextResponse.json(
      { error: "Erreur lors de la sauvegarde" },
      { status: 500 }
    );
  }
}
