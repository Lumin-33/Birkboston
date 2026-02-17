import { NextRequest, NextResponse } from "next/server";
import supabase from "@/lib/supabase/service-client";
import { createClient } from "@supabase/supabase-js";

const publicSupabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/supabase.types';
import slugify from "slugify";

// --- HELPERS ---
async function getShopBySlug(slug: string) {
  const { data, error } = await publicSupabase
    .from("shops")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("Erreur récupération boutique par slug:", error.message);
    return null;
  }
  return data;
}
async function getShopByDomain(custom_domain: string) {
  const { data, error } = await publicSupabase
    .from("shops")
    .select("*")
    .eq("custom_domain", custom_domain)
    .maybeSingle();
  if (error) {
    console.error("Erreur récupération boutique par custom_domain:", error.message);
    return null;
  }
  return data;
}

// --- POST: Recherche ou création de boutique ---
export async function POST(req: NextRequest) {
  // Require authenticated admin for creating shops via public API
  const res = NextResponse.next();
  const authClient = createMiddlewareClient<Database>({ req, res });
  const { data: { user } } = await authClient.auth.getUser();
  const role = (user?.user_metadata as any)?.role;
  if (!user || role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  let { hostname, custom_domain, shop_slug } = body;

  // --- PATCH DEV: Fallback domaine en local ou tunnel ---
  if (
    hostname === "localhost" ||
    hostname === "localhost:3001" ||
    (hostname && hostname.endsWith(".ngrok.io"))
  ) {
    custom_domain = "freshmode.fr";
  }

  // --- Clean www. devant le custom_domain ---
  if (custom_domain && custom_domain.startsWith("www.")) {
    custom_domain = custom_domain.replace(/^www\./, "");
  }

  // --- Recherche par slug ---
  if (shop_slug) {
    const shop = await getShopBySlug(shop_slug);
    if (!shop) return NextResponse.json({ error: "Boutique introuvable (slug)." }, { status: 404 });
    return NextResponse.json({ shop });
  }
  // --- Recherche par custom_domain (legacy) ---
  if (custom_domain && !body.name) {
    const shop = await getShopByDomain(custom_domain);
    if (!shop) return NextResponse.json({ error: "Boutique introuvable (custom_domain)." }, { status: 404 });
    return NextResponse.json({ shop });
  }
  // --- Recherche par hostname (legacy fallback) ---
  if (hostname && !body.name) {
    const shop = await getShopByDomain(hostname);
    if (!shop) return NextResponse.json({ error: "Boutique introuvable (hostname)." }, { status: 404 });
    return NextResponse.json({ shop });
  }

  // --- Création de boutique plug & play ---
  const {
    name,
    custom_domain: cd,
    supplier_id,
    color = "#1DD4B0",
    slogan = "",
    hero_url = "",
    instagram_handle = "",
    logo_url = "",
    template = "birkboston-minimal",
    enable_second_pair_discount = false,
  } = body;

  // Validation des champs requis
  if (!name || !cd || !supplier_id) {
    return NextResponse.json({ error: "Champs requis manquants (name, custom_domain, supplier_id)" }, { status: 400 });
  }

  // Génère un slug propre (slugify custom_domain)
  const slug = slugify(cd, { lower: true }).replace(/\./g, "-");

  // Settings dynamiques stockés en jsonb
  const settings = {
    color,
    slogan,
    hero_url,
    instagram_handle,
    logo_url,
    // Ajoute d'autres settings personnalisables ici
  };

  // Insert en base
  const { data, error } = await supabase
    .from("shops")
    .insert([{
      name,
      slug,
      supplier_id,
      custom_domain: cd,
      template,
      settings,
      logo_url,
      enable_second_pair_discount,
    }])
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // --- Retour succès création boutique ---
  return NextResponse.json({
    success: true,
    shop: {
      id: data.id,
      slug: data.slug,
      url: `https://${cd}`,
      ...data,
    }
  });
}

// --- GET: Liste ou recherche shop par custom_domain (ou tous les shops) ---
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  let customDomain = searchParams.get("custom_domain");

  // Clean www. devant le customDomain si présent
  if (customDomain && customDomain.startsWith("www.")) {
    customDomain = customDomain.replace(/^www\./, "");
  }

  // If a custom_domain is provided, allow public lookup but only return safe fields
  if (customDomain) {
    const { data, error } = await publicSupabase
      .from('shops')
      .select('id,slug,name,custom_domain,template,settings,theme_config,created_at')
      .eq('custom_domain', customDomain);
    if (error) {
      console.error("Erreur récupération boutiques:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    // Ensure we don't leak supplier_id or internal fields
    const safe = (data || []).map((s: any) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      custom_domain: s.custom_domain,
      template: s.template,
      settings: s.settings,
      theme_config: s.theme_config,
      created_at: s.created_at,
    }));
    return NextResponse.json(safe);
  }

  // Otherwise, require admin to list all shops
  try {
    const res = NextResponse.next();
    const authClient = createMiddlewareClient<Database>({ req, res });
    const { data: { user }, error: authError } = await authClient.auth.getUser();

    // Si l'auth échoue, retourner un tableau vide plutôt qu'une erreur 401
    if (authError || !user) {
      console.warn('⚠️ GET /api/shops: Auth failed, returning empty array');
      return NextResponse.json([]);
    }

    const role = (user?.user_metadata as any)?.role;
    if (role !== 'admin') {
      console.warn('⚠️ GET /api/shops: Non-admin user, returning empty array');
      return NextResponse.json([]);
    }

    const { data, error } = await supabase
      .from('shops')
      .select('id,slug,name,custom_domain,template,settings,theme_config,created_at,vercel_project_id')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Erreur récupération boutiques:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('❌ GET /api/shops error:', error);
    // En cas d'erreur, retourner un tableau vide pour éviter de casser le frontend
    return NextResponse.json([]);
  }
}

// --- DELETE: Supprime shop par ID ---
export async function DELETE(req: NextRequest) {
  // Require authenticated admin
  const res = NextResponse.next();
  const authClient = createMiddlewareClient<Database>({ req, res });
  const { data: { user } } = await authClient.auth.getUser();
  const role = (user?.user_metadata as any)?.role;
  if (!user || role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "ID manquant." }, { status: 400 });
  }
  const { error } = await supabase.from("shops").delete().eq("id", id);
  if (error) {
    console.error("Erreur suppression boutique:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
