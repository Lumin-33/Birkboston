// app/api/dashboard/shops/create-full/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase/server-client';
import type { Database } from '@/types/supabase.types';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  const _supabase = await getSupabaseClient();
  const supabase = _supabase as unknown as SupabaseClient<Database>;

  try {
    const body = await req.json();
    const {
      name,
      slug,
      template = 'default',
      theme_config = {},
      payment_provider,
      custom_domain,
      github_template_owner,
      github_template_repo,
    } = body ?? {};

    if (!name || !slug || !payment_provider) {
      return NextResponse.json(
        { error: 'Champs requis manquants: name, slug ou payment_provider' },
        { status: 400 }
      );
    }

    console.log('🚀 [Create Full Shop] Démarrage pour:', { name, slug, custom_domain });

    // ============================================
    // ÉTAPE 0 : Vérifier que slug et custom_domain sont uniques
    // ============================================
    const finalCustomDomain = custom_domain || `${slug}.yourdomain.com`;

    const { data: existingShop } = await supabase
      .from('shops' as any)
      .select('slug, custom_domain')
      .or(`slug.eq.${slug},custom_domain.eq.${finalCustomDomain}`)
      .maybeSingle() as { data: { slug: string; custom_domain: string | null } | null };

    if (existingShop) {
      console.error('❌ Boutique déjà existante:', existingShop);
      return NextResponse.json(
        { 
          error: existingShop.slug === slug 
            ? `Le slug "${slug}" est déjà utilisé` 
            : `Le domaine "${finalCustomDomain}" est déjà utilisé`,
          existing: existingShop
        },
        { status: 409 }
      );
    }

    // ============================================
    // ÉTAPE 1 : Vérifier l'utilisateur connecté
    // ============================================
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();
    
    if (userErr || !user?.id || !user.email) {
      return NextResponse.json(
        { error: 'Utilisateur non authentifié' },
        { status: 401 }
      );
    }

    // ============================================
    // ÉTAPE 2 : Récupérer ou créer le supplier
    // ============================================
    const { data: supplierRow, error: supFetchErr } = await supabase
      .from('suppliers' as any)
      .select('id')
      .eq('email', user.email)
      .maybeSingle();

    if (supFetchErr) {
      console.error('Erreur lecture suppliers:', supFetchErr);
      return NextResponse.json({ error: supFetchErr.message }, { status: 500 });
    }

    let supplierId: string | null =
      (supplierRow as { id?: string } | null)?.id ?? null;

    if (!supplierId) {
      const supplierInsert: Database['public']['Tables']['suppliers']['Insert'] = {
        name: String(name),
        email: user.email,
        phone: null,
        address: null,
        created_at: null,
        updated_at: null,
      };

      const { data: newSup, error: supCreateErr } = await supabase
        .from('suppliers' as any)
        .insert([supplierInsert] as any)
        .select('id')
        .single();

      const newSupplierId = (newSup as { id?: string } | null)?.id ?? null;
      if (supCreateErr || !newSupplierId) {
        console.error('Erreur création supplier:', supCreateErr);
        return NextResponse.json(
          { error: supCreateErr?.message || 'Supplier creation failed' },
          { status: 500 }
        );
      }
      supplierId = newSupplierId;
    }

    // ============================================
    // ÉTAPE 3 : Créer le repo GitHub depuis template
    // ============================================
    let repoFullName: string | null = null;
    let repoUrl: string | null = null;

    const githubToken = process.env.GITHUB_TOKEN;
    const templateOwner =
      github_template_owner ||
      process.env.GITHUB_TEMPLATE_OWNER ||
      process.env.GITHUB_DEFAULT_OWNER ||
      'your-org';
    // 🛡️ toujours préférer une repo template explicite ; si manquant, on retombe sur le nom du template
    const templateRepo =
      github_template_repo ||
      process.env.GITHUB_TEMPLATE_REPO ||
      template;
    const repoName = `shop-${slug}`;

    console.log('🔍 [GitHub] Config:', {
      hasToken: !!githubToken,
      templateOwner,
      templateRepo,
      repoName,
      defaultOwner: process.env.GITHUB_DEFAULT_OWNER
    });

    if (githubToken) {
      try {
        const ghPayload = {
          name: repoName,
          private: true,
          owner: process.env.GITHUB_DEFAULT_OWNER || templateOwner,
          description: `Boutique ${name} - Généré depuis Lumin33`,
        };

        console.log('📤 [GitHub] Appel API avec:', ghPayload);

        const ghRes = await fetch(
          `https://api.github.com/repos/${templateOwner}/${templateRepo}/generate`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${githubToken}`,
              Accept: 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28',
            },
            body: JSON.stringify(ghPayload),
          }
        );

        const responseText = await ghRes.text();
        console.log('📥 [GitHub] Statut:', ghRes.status, 'Body:', responseText);

        if (ghRes.ok) {
          const ghData = JSON.parse(responseText);
          repoFullName = ghData.full_name;
          repoUrl = ghData.html_url;
          console.log('✅ [GitHub] Repo créé:', repoFullName);
        } else {
          console.error('❌ [GitHub] Échec création repo:', {
            status: ghRes.status,
            error: responseText
          });
          // Ne pas bloquer la création de boutique
        }
      } catch (ghError: any) {
        console.error('❌ [GitHub] Exception:', ghError.message, ghError.stack);
      }
    } else {
      console.warn('⚠️ [GitHub] GITHUB_TOKEN non configuré, skip création repo');
    }

    // ============================================
    // ÉTAPE 4 : Créer le projet Vercel et déployer
    // ============================================
    let vercelProjectId: string | null = null;
    let vercelProjectName: string | null = null;
    let vercelProdUrl: string | null = null;
    let vercelTeamId: string | null = process.env.VERCEL_TEAM_ID || null;
    let deploymentStatus: string = 'pending';

    const vercelToken = process.env.VERCEL_TOKEN;

    if (vercelToken && repoFullName) {
      try {
        const vercelPayload: any = {
          name: slug,
          framework: 'nextjs',
          gitRepository: {
            type: 'github',
            repo: repoFullName,
          },
          environmentVariables: [
            { key: 'NEXT_PUBLIC_SHOP_NAME', value: name, target: ['production', 'preview'] },
            { key: 'NEXT_PUBLIC_SHOP_SLUG', value: slug, target: ['production', 'preview'] },
            { key: 'NEXT_PUBLIC_PAYMENT_PROVIDER', value: payment_provider, target: ['production', 'preview'] },
          ],
        };

        // Vercel attend le teamId dans la querystring, pas seulement dans le body
        const teamQuery = vercelTeamId ? `?teamId=${encodeURIComponent(vercelTeamId)}` : '';

        if (vercelTeamId) {
          vercelPayload.teamId = vercelTeamId;
        }

        const vercelRes = await fetch(`https://api.vercel.com/v9/projects${teamQuery}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${vercelToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(vercelPayload),
        });

        if (vercelRes.ok) {
          const vercelData = await vercelRes.json();
          vercelProjectId = vercelData.id;
          vercelProjectName = vercelData.name;
          vercelProdUrl = `https://${slug}.vercel.app`;
          deploymentStatus = 'deploying';
          console.log('✅ Projet Vercel créé:', vercelProjectId);

          // Configurer le domaine custom si fourni
          if (custom_domain && vercelProjectId) {
            try {
              const domainPayload: any = {
                name: custom_domain,
              };
              const domainQuery = vercelTeamId
                ? `?teamId=${encodeURIComponent(vercelTeamId)}`
                : '';

              if (vercelTeamId) {
                domainPayload.teamId = vercelTeamId;
              }

              const domainRes = await fetch(
                `https://api.vercel.com/v9/projects/${vercelProjectId}/domains${domainQuery}`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${vercelToken}`,
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(domainPayload),
                }
              );

              if (domainRes.ok) {
                console.log('✅ Domaine configuré:', custom_domain);
              } else {
                console.warn('⚠️ Échec config domaine:', await domainRes.text());
              }
            } catch (domainError: any) {
              console.warn('⚠️ Erreur config domaine (non bloquant):', domainError.message);
            }
          }
        } else {
          const errText = await vercelRes.text();
          console.warn('⚠️ Échec création projet Vercel (non bloquant):', errText);
          deploymentStatus = 'failed';
        }
      } catch (vercelError: any) {
        console.warn('⚠️ Erreur Vercel (non bloquant):', vercelError.message);
        deploymentStatus = 'failed';
      }
    } else {
      console.warn('⚠️ VERCEL_TOKEN non configuré ou pas de repo GitHub, skip Vercel');
      deploymentStatus = 'skipped';
    }

    // ============================================
    // ÉTAPE 5 : Enregistrer la boutique en base
    // ============================================
    console.log('💾 [DB] Enregistrement boutique:', { slug, finalCustomDomain });

    // Composants par défaut selon le template
    const defaultComponents = {
      default: ['hero', 'grid', 'footer'],
      minimal: ['hero', 'grid', 'footer'],
      luxury: ['hero', 'carousel', 'grid', 'testimonials', 'footer'],
      editorial: ['hero', 'articles', 'footer'],
      birkboston: ['homepage', 'productPage', 'reviews', 'shippingTracker', 'billingPage', 'faQPage', 'termsShopPage', 'legalMentionPage', 'ContactPageSolena'],
      solena: ['homepage', 'productPage', 'reviews', 'shippingTracker', 'billingPage', 'faQPage', 'termsShopPage', 'legalMentionPage', 'ContactPageSolena'],
      ticketmaster: ['tmNavbar', 'tmFooter', 'eventList'],
    };

    const templateKey = (template || 'default').toLowerCase() as keyof typeof defaultComponents;
    const componentsToUse = defaultComponents[templateKey] || defaultComponents.default;

    const themeConfig = {
      template: (theme_config as any)?.template || template,
      colors:
        (theme_config as any)?.colors ??
        { primary: '#232526', secondary: '#d4af37' },
      components: Array.isArray((theme_config as any)?.components)
        ? (theme_config as any).components
        : componentsToUse,
    } as Database['public']['Tables']['shops']['Insert']['theme_config'];

    const shopInsert: Database['public']['Tables']['shops']['Insert'] = {
      name: String(name),
      slug: String(slug),
      supplier_id: String(supplierId),
      owner_id: user.id,
      custom_domain: String(finalCustomDomain),
      template: String(template),
      payment_provider: String(payment_provider),
      theme_config: themeConfig,
      settings: {
        github_repo_full_name: repoFullName,
        github_repo_url: repoUrl,
        vercel_project_id: vercelProjectId,
        vercel_project_name: vercelProjectName,
        vercel_prod_url: vercelProdUrl,
        vercel_team_id: vercelTeamId,
        deployment_status: deploymentStatus,
        deployment_logs: {
          created_at: new Date().toISOString(),
          github: repoFullName ? 'success' : 'skipped',
          vercel: vercelProjectId ? 'success' : deploymentStatus,
        },
      } as any,
      is_active: true,
      updated_at: new Date().toISOString(),
    };

    const { data: shop, error: shopErr } = await supabase
      .from('shops' as any)
      .insert([shopInsert] as any)
      .select()
      .single();

    if (shopErr) {
      console.error('Erreur insertion shop:', shopErr);
      return NextResponse.json({ error: shopErr.message }, { status: 500 });
    }

    console.log('✅ Boutique enregistrée en base:', (shop as any)?.id);

    // ============================================
    // RETOUR
    // ============================================
    return NextResponse.json({
      success: true,
      shop,
      github: {
        repo_full_name: repoFullName,
        repo_url: repoUrl,
        status: repoFullName ? 'created' : 'skipped',
      },
      vercel: {
        project_id: vercelProjectId,
        project_name: vercelProjectName,
        prod_url: vercelProdUrl,
        custom_domain: custom_domain || null,
        status: deploymentStatus,
      },
    }, { status: 201 });
  } catch (err: any) {
    console.error('❌ Erreur générale create-full:', err);
    return NextResponse.json(
      { error: err?.message || 'Unknown error' },
      { status: 500 }
    );
  }
}
