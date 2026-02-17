// app/api/dashboard/shop-stats-with-vercel/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase/server-client";
import type { Database } from "@/types/supabase.types";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function GET(req: NextRequest) {
  try {
    const _supabase = await getSupabaseClient();
    const supabase = _supabase as unknown as SupabaseClient<Database>;

    // Vérifier l'authentification
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Récupérer les paramètres
    const { searchParams } = new URL(req.url);
    const shopId = searchParams.get('shopId');
    const period = searchParams.get('period') || 'today';
    const filterType = searchParams.get('filterType') || 'day';
    const isAllShops = shopId === 'all';

    console.log(`📊 Getting stats for shop: ${shopId}, period: ${period}, filterType: ${filterType}`);

    // Calcul de la date de cutoff selon le filtre
    let cutoffStr: string;

    if (filterType === "day") {
      if (period === "today") {
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        cutoffStr = `${yyyy}-${mm}-${dd}`;
      } else if (period === "yesterday") {
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        const yyyy = yesterday.getFullYear();
        const mm = String(yesterday.getMonth() + 1).padStart(2, '0');
        const dd = String(yesterday.getDate()).padStart(2, '0');
        cutoffStr = `${yyyy}-${mm}-${dd}`;
      } else {
        // Par défaut: aujourd'hui
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        cutoffStr = `${yyyy}-${mm}-${dd}`;
      }
    } else if (filterType === "month") {
      // period est au format "2025-01"
      const [year, month] = period.split('-');
      cutoffStr = `${year}-${month}-01`;
    } else {
      // Plage de jours
      const days = parseInt(period);
      const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const yyyy = cutoff.getFullYear();
      const mm = String(cutoff.getMonth() + 1).padStart(2, '0');
      const dd = String(cutoff.getDate()).padStart(2, '0');
      cutoffStr = `${yyyy}-${mm}-${dd}`;
    }

    console.log(`📅 Cutoff date: ${cutoffStr}`);

    // 1. Récupérer les stats shop_stats (données internes)
    let statsQuery = supabase
      .from("shop_stats")
      .select("*")
      .gte("date", cutoffStr)
      .order("date", { ascending: true });

    if (!isAllShops && shopId) {
      statsQuery = statsQuery.eq("shop_id", shopId);
    }

    const { data: statsData, error: statsError } = await statsQuery;
    if (statsError) console.error("Stats error:", statsError);

    // 2. Récupérer les commandes et CA (données internes)
    let ordersQuery = supabase
      .from("orders")
      .select("id,total,margin,created_at")
      .gte("created_at", `${cutoffStr}T00:00:00`);

    if (!isAllShops && shopId) {
      ordersQuery = ordersQuery.eq("shop_id", shopId);
    }

    const { data: ordersData, error: ordersError } = await ordersQuery;
    if (ordersError) console.error("Orders error:", ordersError);

    // 3. Si une boutique spécifique est sélectionnée, récupérer son vercel_project_id
    let vercelStats = null;
    let vercelProjectId = null;
    
    if (!isAllShops && shopId) {
      const { data: shop, error: shopError } = await supabase
        .from("shops")
        .select("vercel_project_id")
        .eq("id", shopId)
        .single() as { data: { vercel_project_id: string | null } | null; error: any };

      if (!shopError && shop?.vercel_project_id) {
        vercelProjectId = shop.vercel_project_id;
        console.log(`🔗 Found Vercel project ID: ${vercelProjectId} for shop: ${shopId}`);
        
        // Utiliser notre API interne /api/vercel/analytics qui récupère depuis le drain
        try {
          // Construire l'URL avec les dates appropriées
          const analyticsUrl = new URL(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/vercel/analytics`);
          analyticsUrl.searchParams.set('projectId', vercelProjectId);
          analyticsUrl.searchParams.set('from', cutoffStr);
          analyticsUrl.searchParams.set('to', new Date().toISOString().split('T')[0]);

          console.log(`📊 Calling /api/vercel/analytics for project ${vercelProjectId}...`);

          const vercelRes = await fetch(analyticsUrl.toString(), {
            headers: {
              'Content-Type': 'application/json',
            },
          });
          
          if (vercelRes.ok) {
            vercelStats = await vercelRes.json();
            console.log(`✅ Vercel stats retrieved for project ${vercelProjectId}:`, {
              totalVisits: vercelStats.totalVisits,
              onlineUsers: vercelStats.onlineUsers,
              uniqueSessions: vercelStats.uniqueSessions,
              bounceRate: vercelStats.bounceRate,
            });
          } else {
            const errorText = await vercelRes.text();
            console.warn(`⚠️ Failed to fetch Vercel stats: ${vercelRes.status} - ${errorText}`);
          }
        } catch (error) {
          console.error("❌ Error fetching Vercel stats:", error);
        }
      } else {
        console.log(`ℹ️ No Vercel project mapped for shop ${shopId}`);
      }
    }

    // 4. Calculer les métriques
    const totalViews = (statsData || []).reduce((sum: number, day: any) => sum + (day.views || 0), 0);
    const totalClicks = (statsData || []).reduce((sum: number, day: any) => sum + (day.product_clicks || 0), 0);

    let orderCount = 0, totalRevenue = 0, totalMargin = 0;
    if (ordersData && Array.isArray(ordersData)) {
      orderCount = ordersData.length;
      totalRevenue = ordersData.reduce((sum: number, o: any) => sum + (o.total || 0), 0);
      totalMargin = ordersData.reduce((sum: number, o: any) => sum + (o.margin || 0), 0);
    }

    const conversionRate = totalViews > 0 ? ((orderCount / totalViews) * 100).toFixed(2) : "0.00";

    console.log(`💰 Final stats - Views: ${totalViews}, Clicks: ${totalClicks}, Orders: ${orderCount}, Revenue: ${totalRevenue}, Margin: ${totalMargin}`);

    return NextResponse.json({
      success: true,
      stats: {
        totalViews,
        totalClicks,
        orderCount,
        totalRevenue,
        totalMargin,
        conversionRate,
      },
      shopStats: statsData || [],
      orderStats: ordersData || [],
      vercelStats: vercelStats || null,
      vercelProjectId: vercelProjectId || null,
      period: cutoffStr,
      filterType,
    });
  } catch (error: any) {
    console.error("❌ Unexpected error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
