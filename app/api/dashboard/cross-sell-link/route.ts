import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export async function POST(req: Request) {
  try {
    const { source_shop_id, target_shop_id, event_ids, product_ids, item_type = "event" } = await req.json();

    if (!source_shop_id || !target_shop_id) {
      return NextResponse.json({ success: false, error: "Paramètres manquants" }, { status: 400 });
    }

    // Déterminer les IDs à utiliser
    const ids = item_type === "event" ? event_ids : product_ids;
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ success: false, error: "Au moins un élément est requis" }, { status: 400 });
    }

    if (source_shop_id === target_shop_id) {
      return NextResponse.json({ success: false, error: "Source et cible ne peuvent pas être identiques" }, { status: 400 });
    }

    const supabase = createServiceClient();

    /* ──────────────── Étape 1 : Créer les liens cross-sell ──────────────── */
    const linkRows = ids.map((itemId: string) => ({
      source_shop_id,
      target_shop_id,
      item_type,
      event_id: item_type === "event" ? itemId : null,
      product_id: item_type === "product" ? itemId : null,
      created_at: new Date().toISOString(),
    }));

    const { error: linkError } = await supabase
      .from("cross_sell_links")
      .insert(linkRows)
      .select();

    // Ignorer les erreurs de doublons (code 23505)
    if (linkError && linkError.code !== '23505') {
      throw linkError;
    }

    // Si c'est des produits, dupliquer les produits dans la boutique destination
    if (item_type === "product") {
      /* ──────────────── Étape 2 : Récupérer les produits source ──────────────── */
      const { data: sourceProducts, error: fetchError } = await supabase
        .from("products")
        .select("*")
        .in("id", ids)
        .eq("shop_id", source_shop_id);

      if (fetchError) throw fetchError;
      if (!sourceProducts?.length)
        return NextResponse.json({ success: false, error: "Aucun produit trouvé dans la boutique source" }, { status: 404 });

      /* ──────────────── Étape 3 : Dupliquer les produits ──────────────── */
      const duplicatedProducts = sourceProducts.map((prod) => {
        const { id, created_at, updated_at, slug, category_id, collection_id, ...rest } = prod;

        // Générer un nouveau slug unique
        const newSlug = slug ? `${slug}-${target_shop_id.slice(0, 4)}` : null;

        return {
          ...rest,
          slug: newSlug,
          shop_id: target_shop_id,
          // On remet pas les références aux catégories/collections (elles peuvent ne pas exister dans la shop destination)
          category_id: null,
          collection_id: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      });

      const { data: insertedProducts, error: insertError } = await supabase
        .from("products")
        .insert(duplicatedProducts)
        .select("*");

      if (insertError) throw insertError;

      return NextResponse.json({
        success: true,
        message: `✅ ${insertedProducts.length} produit${insertedProducts.length > 1 ? "s" : ""} copié${insertedProducts.length > 1 ? "s" : ""} en cross-sell.`,
        linked: ids.length,
        copied: insertedProducts.length,
      });
    }

    /* ──────────────── Étape 2 : Récupérer les événements source ──────────────── */
    const { data: sourceEvents, error: fetchError } = await supabase
      .from("events")
      .select("*")
      .in("id", ids)
      .eq("shop_id", source_shop_id);

    if (fetchError) throw fetchError;
    if (!sourceEvents?.length)
      return NextResponse.json({ success: false, error: "Aucun événement trouvé dans la boutique source" }, { status: 404 });

    /* ──────────────── Étape 3 : Dupliquer les événements ──────────────── */
    const duplicatedEvents = sourceEvents.map((ev) => {
      const { id, created_at, updated_at, slug, ...rest } = ev;

      return {
        ...rest,
        slug: `${slug}-${target_shop_id.slice(0, 4)}`, // évite les doublons uniques
        shop_id: target_shop_id,
        is_active: true,
        source_event_id: id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    });

    const { data: insertedEvents, error: insertError } = await supabase
      .from("events")
      .insert(duplicatedEvents)
      .select("*");

    if (insertError) throw insertError;

    const results = [];

    /* ──────────────── Étape 4 : Copier les sessions, catégories et index ──────────────── */
    for (const srcEv of sourceEvents) {
      const tgtEv = insertedEvents.find((e) => e.source_event_id === srcEv.id);
      if (!tgtEv) continue;

      // → Récupérer les sessions du source
      const { data: sessions, error: sessErr } = await supabase
        .from("event_sessions")
        .select("*, event_session_categories(*)")
        .eq("event_id", srcEv.id);

      if (sessErr) throw sessErr;

      const sessionResults = [];

      for (const s of sessions || []) {
        const { id: sessionId, event_session_categories, ...rest } = s;

        // → Créer nouvelle session liée au nouvel event
        const { data: newSess, error: newSessErr } = await supabase
          .from("event_sessions")
          .insert({
            ...rest,
            event_id: tgtEv.id,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (newSessErr) throw newSessErr;

        // → Copier les catégories liées
        if (Array.isArray(event_session_categories) && event_session_categories.length > 0) {
          const catInsert = event_session_categories.map((c) => ({
            session_id: newSess.id,
            name: c.name,
            price: c.price,
            is_sold_out: c.is_sold_out,
            category_code: c.category_code,
            sold_out_message: c.sold_out_message,
            created_at: new Date().toISOString(),
          }));

          const { error: catErr } = await supabase.from("event_session_categories").insert(catInsert);
          if (catErr) throw catErr;
        }

        sessionResults.push(newSess.id);
      }

      /* ──────────────── Étape 5 : Copier les index associés ──────────────── */
      // event_months_index
      const { data: monthsIdx } = await supabase
        .from("event_months_index")
        .select("*")
        .eq("event_id", srcEv.id)
        .maybeSingle();

      if (monthsIdx) {
        const { error: monthErr } = await supabase.from("event_months_index").insert({
          ...monthsIdx,
          event_id: tgtEv.id,
          id: crypto.randomUUID(),
        });
        if (monthErr) console.warn("⚠️ month index not copied:", monthErr.message);
      }

      // event_search_index
      const { data: searchIdx } = await supabase
        .from("event_search_index")
        .select("*")
        .eq("event_id", srcEv.id)
        .maybeSingle();

      if (searchIdx) {
        const { error: searchErr } = await supabase.from("event_search_index").insert({
          ...searchIdx,
          event_id: tgtEv.id,
          id: crypto.randomUUID(),
        });
        if (searchErr) console.warn("⚠️ search index not copied:", searchErr.message);
      }

      // event_sessions_agg
      const { data: aggIdx } = await supabase
        .from("event_sessions_agg")
        .select("*")
        .eq("event_id", srcEv.id)
        .maybeSingle();

      if (aggIdx) {
        const { error: aggErr } = await supabase.from("event_sessions_agg").insert({
          ...aggIdx,
          event_id: tgtEv.id,
          id: crypto.randomUUID(),
        });
        if (aggErr) console.warn("⚠️ agg index not copied:", aggErr.message);
      }

      results.push({
        source_event: srcEv.id,
        target_event: tgtEv.id,
        sessions_copied: sessionResults.length,
      });
    }

    /* ──────────────── Étape 6 : Retour succès ──────────────── */
    return NextResponse.json({
      success: true,
      copied: insertedEvents.length,
      message: `✅ ${insertedEvents.length} événement${insertedEvents.length > 1 ? "s" : ""}, sessions, catégories et index copiés.`,
      details: results,
    });
  } catch (err: any) {
    console.error("❌ Cross-sell error:", err);
    return NextResponse.json({ success: false, error: err.message || "Erreur serveur" }, { status: 500 });
  }
}
