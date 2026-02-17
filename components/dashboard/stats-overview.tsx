"use client";

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Eye, MousePointerClick, ShoppingBag, TrendingUp } from "lucide-react";

type StatsOverviewProps = {
  adminMode?: boolean;
  shopId?: string;
  supplierId?: string;
};

export function StatsOverview({ adminMode = false, shopId, supplierId }: StatsOverviewProps) {
  const [stats, setStats] = useState<any[]>([]);
  const [orderStats, setOrderStats] = useState<{ orderCount: number; totalRevenue: number; totalMargin: number }>({ orderCount: 0, totalRevenue: 0, totalMargin: 0 });
  const [period, setPeriod] = useState("7");
  const [loading, setLoading] = useState(true);
  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line
  }, [period, shopId, supplierId]);

  async function fetchStats() {
    setLoading(true);

    // Dates
    const days = parseInt(period);
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const yyyy = cutoff.getFullYear();
    const mm = String(cutoff.getMonth() + 1).padStart(2, '0');
    const dd = String(cutoff.getDate()).padStart(2, '0');
    const cutoffStr = `${yyyy}-${mm}-${dd}`;

    // 1. Stats par jour pour la courbe (shop_stats)
    let statsQuery = supabase.from("shop_stats").select("*").gte("date", cutoffStr).order("date", { ascending: true });
    if (shopId) statsQuery = statsQuery.eq("shop_id", shopId);
    if (supplierId) statsQuery = statsQuery.eq("supplier_id", supplierId);
    const { data: statsData, error: statsError } = await statsQuery;
    if (statsError) console.error(statsError);
    setStats(statsData || []);


    // 2. Commandes et CA réels (orders)
    let ordersQuery = supabase
      .from("orders")
      .select("id,total,margin,created_at")
      .gte("created_at", `${cutoffStr}T00:00:00`);

    if (shopId) {
      ordersQuery = ordersQuery.eq("shop_id", shopId);
    }

    // ⚠️ Attend la promesse APRÈS tous les filtres
    const { data: ordersData, error: ordersError } = await ordersQuery;

    if (ordersError) console.error(ordersError);

    let orderCount = 0, totalRevenue = 0, totalMargin = 0;
    if (ordersData && Array.isArray(ordersData)) {
      orderCount = ordersData.length;
      totalRevenue = ordersData.reduce((sum, o) => sum + (o.total || 0), 0);
      totalMargin = ordersData.reduce((sum, o) => sum + (o.margin || 0), 0);
    }

    setOrderStats({ orderCount, totalRevenue, totalMargin });
    setLoading(false);
  }

  const totalViews = stats.reduce((sum, day) => sum + (day.views || 0), 0);
  const totalClicks = stats.reduce((sum, day) => sum + (day.product_clicks || 0), 0);
  const conversionRate = totalViews > 0 ? ((orderStats.orderCount / totalViews) * 100).toFixed(2) : "0.00";

  return (
    <div className="space-y-6">
      {/* Header + période */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">
          Statistiques {shopId ? "boutique" : adminMode ? "globales" : ""}
        </h2>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Période" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7 derniers jours</SelectItem>
            <SelectItem value="30">30 derniers jours</SelectItem>
            <SelectItem value="90">90 derniers jours</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Cartes stats */}
      <div className={`grid gap-4 ${adminMode ? "md:grid-cols-6" : "md:grid-cols-4"} lg:grid-cols-6`}>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vues totales</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalViews}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clics produits</CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalClicks}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Commandes</CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{orderStats.orderCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taux de conversion</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{conversionRate}%</div>
          </CardContent>
        </Card>
        {adminMode && (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Chiffre d’affaires</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {orderStats.totalRevenue.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Marge nette</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {orderStats.totalMargin.toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* LineChart */}
      <Card>
        <CardHeader>
          <CardTitle>Évolution des performances</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={stats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="views"
                stroke="hsl(var(--chart-1))"
                name="Vues"
              />
              <Line
                type="monotone"
                dataKey="product_clicks"
                stroke="hsl(var(--chart-2))"
                name="Clics"
              />
              <Line
                type="monotone"
                dataKey="orders"
                stroke="hsl(var(--chart-3))"
                name="Commandes"
              />
              {adminMode && (
                <>
                  <Line
                    type="monotone"
                    dataKey="total_revenue"
                    stroke="hsl(var(--chart-4))"
                    name="CA (stat)"
                  />
                  <Line
                    type="monotone"
                    dataKey="margin"
                    stroke="hsl(var(--chart-5))"
                    name="Marge (stat)"
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
