'use client';

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Menu, AlertCircle, CheckCircle, Link as LinkIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Eye, MousePointerClick, ShoppingBag, TrendingUp } from "lucide-react";

type Shop = { id: string; name: string; vercel_project_id?: string | null };

interface DashboardOverviewProps {
  onVercelProjectChange?: (projectId: string | null) => void;
}

export function DashboardOverview({ onVercelProjectChange }: DashboardOverviewProps) {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shops, setShops] = useState<Shop[]>([]);
  const [selectedShopId, setSelectedShopId] = useState<string>("");
  const [stats, setStats] = useState<any[]>([]);
  const [orderStats, setOrderStats] = useState({ orderCount: 0, totalRevenue: 0, totalMargin: 0 });
  const [period, setPeriod] = useState("today"); // Par défaut: aujourd'hui
  const [filterType, setFilterType] = useState("day"); // "day", "month", "range"
  const [vercelStats, setVercelStats] = useState<any>(null);
  const [vercelProjectId, setVercelProjectId] = useState<string | null>(null);

  // Charger les shops au montage
  useEffect(() => {
    fetch("/api/shops")
      .then((r) => r.json())
      .then((arr) => {
        const s = Array.isArray(arr) ? arr.map((x: any) => ({ 
          id: x.id, 
          name: x.name,
          vercel_project_id: x.vercel_project_id || null
        })) : [];
        setShops(s);
        if (!selectedShopId) {
          setSelectedShopId("all");
        }
      })
      .catch(() => setShops([]));
  }, []);

  // Charger les données en fonction de la boutique et la période
  useEffect(() => {
    if (selectedShopId) {
      fetchShopStats();
      const interval = setInterval(fetchShopStats, 30000);
      return () => clearInterval(interval);
    }
  }, [selectedShopId, period, filterType]);

  const fetchShopStats = async () => {
    if (!selectedShopId) return;
    try {
      console.log(`🔄 Fetching combined stats for shop: ${selectedShopId}, period: ${period}, filterType: ${filterType}`);

      // Utiliser l'API qui fait l'union entre les données Vercel et les données du shop
      const response = await fetch(
        `/api/dashboard/shop-stats-with-vercel?shopId=${encodeURIComponent(selectedShopId)}&period=${encodeURIComponent(period)}&filterType=${encodeURIComponent(filterType)}`,
        { cache: 'no-store' }
      );

      if (!response.ok) {
        console.error(`❌ Failed to fetch stats: ${response.status}`);
        return;
      }

      const data = await response.json();
      console.log(`✅ Combined stats received:`, data);

      // Mettre à jour les stats locales
      setStats(data.shopStats || []);
      setOrderStats({
        orderCount: data.stats.orderCount,
        totalRevenue: data.stats.totalRevenue,
        totalMargin: data.stats.totalMargin,
      });
      
      // Stocker les données Vercel si disponibles
      if (data.vercelStats) {
        setVercelStats(data.vercelStats);
        setVercelProjectId(data.vercelProjectId);
        
        // Notifier le parent du changement de projectId
        if (onVercelProjectChange) {
          onVercelProjectChange(data.vercelProjectId);
        }
        
        console.log(`🌐 Vercel Web Analytics data (project: ${data.vercelProjectId}):`, {
          totalVisits: data.vercelStats.totalVisits,
          onlineUsers: data.vercelStats.onlineUsers,
          uniqueSessions: data.vercelStats.uniqueSessions,
          bounceRate: data.vercelStats.bounceRate,
        });
        
        // BONUS: Fetch also directly from /api/vercel/analytics for realtime data
        if (data.vercelProjectId) {
          console.log(`📡 Fetching realtime Vercel analytics for project: ${data.vercelProjectId}`);
          try {
            // Construire les dates au format YYYY-MM-DD
            const today = new Date();
            const todayStr = today.toISOString().split('T')[0];
            
            const vercelUrl = `/api/vercel/analytics?projectId=${encodeURIComponent(data.vercelProjectId)}&from=${todayStr}&to=${todayStr}`;
            console.log(`📍 Fetching from URL: ${vercelUrl}`);
            
            const vercelResponse = await fetch(vercelUrl, { cache: 'no-store' });
            console.log(`📊 Vercel API response status: ${vercelResponse.status}`);
            
            if (vercelResponse.ok) {
              const vercelData = await vercelResponse.json();
              console.log(`✅ Realtime Vercel analytics response:`, vercelData);
              console.log(`✅ Realtime Vercel analytics values:`, {
                totalVisits: vercelData.totalVisits,
                onlineUsers: vercelData.onlineUsers,
                uniqueSessions: vercelData.uniqueSessions,
                bounceRate: vercelData.bounceRate,
                topPaths: vercelData.topPaths?.length || 0,
                topCountries: vercelData.topCountries?.length || 0,
              });
              // Mettre à jour avec les données en temps réel
              setVercelStats(vercelData);
            } else {
              console.error(`❌ Vercel API error: ${vercelResponse.status} - ${vercelResponse.statusText}`);
              const errorData = await vercelResponse.json();
              console.error(`❌ Vercel API error details:`, errorData);
            }
          } catch (vercelErr) {
            console.error(`❌ Failed to fetch realtime Vercel analytics:`, vercelErr);
          }
        }
      } else {
        setVercelStats(null);
        setVercelProjectId(null);
        
        // Notifier le parent qu'il n'y a pas de projectId
        if (onVercelProjectChange) {
          onVercelProjectChange(null);
        }
        
        if (selectedShopId !== "all") {
          console.log(`ℹ️ No Vercel project mapped for this shop`);
        }
      }

      console.log(`💰 Order stats - Count: ${data.stats.orderCount}, Revenue: ${data.stats.totalRevenue}, Margin: ${data.stats.totalMargin}`);
      console.log(`📊 Display values - Views: ${data.vercelStats?.totalVisits || data.shopStats?.length}, Conversion: ${((data.stats.orderCount / (data.vercelStats?.totalVisits || 1)) * 100).toFixed(2)}%`);
    } catch (error) {
      console.error("❌ Erreur lors du chargement des données:", error);
    }
  };

  // Calculs des totaux
  const totalViews = stats.reduce((sum, day) => sum + (day.views || 0), 0);
  const totalClicks = stats.reduce((sum, day) => sum + (day.product_clicks || 0), 0);
  
  // Utiliser les données Vercel pour les vues totales si disponibles
  const displayTotalViews = vercelStats?.totalVisits !== undefined && vercelStats.totalVisits > 0 
    ? vercelStats.totalVisits 
    : totalViews;
  
  // Calcul du taux de conversion: (commandes / vues totales) * 100
  const conversionRate = displayTotalViews > 0 
    ? ((orderStats.orderCount / displayTotalViews) * 100).toFixed(2) 
    : "0.00";

  // Calcul de la marge nette: 33% du chiffre d'affaires
  // Si on a une marge en BDD, utiliser celle-ci, sinon calculer 33%
  const displayMargin = orderStats.totalMargin > 0 
    ? orderStats.totalMargin 
    : (orderStats.totalRevenue * 0.33);

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
  }, [isMobileMenuOpen]);

  const Navbar = () => (
    <>
      <div className="flex justify-between items-center mb-6 md:hidden">
        <h2 className="text-2xl font-bold">Tableau de bord</h2>
        <button
          className="p-2 rounded-md border"
          onClick={() => setMobileMenuOpen(!isMobileMenuOpen)}
          title="Ouvrir le menu"
          aria-label="Ouvrir le menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="bg-white w-64 p-4 shadow-lg flex flex-col gap-4">
            <button
              className="self-end text-sm text-red-500"
              onClick={() => setMobileMenuOpen(false)}
            >
              Fermer
            </button>
            <Link href="/dashboard" className="text-sm font-medium hover:text-primary">Dashboard</Link>
            <Link href="/dashboard/shops" className="text-sm font-medium hover:text-primary">Shops</Link>
            <Link href="/dashboard/products" className="text-sm font-medium hover:text-primary">Produits</Link>
            <Link href="/dashboard/stats" className="text-sm font-medium hover:text-primary">Stats</Link>
            <Link href="/dashboard/orders" className="text-sm font-medium hover:text-primary">Commandes</Link>
            <Link href="/dashboard/suppliers" className="text-sm font-medium hover:text-primary">Fournisseurs</Link>
          </div>
          <div
            className="flex-1 bg-black bg-opacity-30"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}
    </>
  );

  return (
    <section className="p-4 md:p-6">
      <Navbar />

      {/* Header + sélecteur boutique et période */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div className="flex-1">
          <h2 className="text-2xl font-bold tracking-tight">Statistiques</h2>
          
          {/* Indicateur de mapping Vercel */}
          {selectedShopId && selectedShopId !== "all" && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              {(() => {
                const selectedShop = shops.find(s => s.id === selectedShopId);
                if (selectedShop?.vercel_project_id) {
                  return (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-green-700">
                        Vercel mappé: <strong>{selectedShop.vercel_project_id}</strong>
                      </span>
                    </>
                  );
                } else {
                  return (
                    <>
                      <AlertCircle className="h-4 w-4 text-orange-600" />
                      <span className="text-orange-700">
                        Pas de projet Vercel mappé
                      </span>
                      <Link 
                        href="/dashboard/vercel-mapping" 
                        className="ml-2 text-blue-600 hover:text-blue-800 underline flex items-center gap-1"
                      >
                        <LinkIcon className="h-3 w-3" />
                        Configurer le mapping
                      </Link>
                    </>
                  );
                }
              })()}
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-3 w-full md:w-auto flex-wrap">
          <Select value={selectedShopId} onValueChange={setSelectedShopId}>
            <SelectTrigger className="w-full md:w-[220px]">
              <SelectValue placeholder="Sélectionner une boutique" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                Toutes les boutiques
              </SelectItem>
              {shops.map((shop) => (
                <SelectItem key={shop.id} value={shop.id}>
                  {shop.name}
                  {shop.vercel_project_id && ` ✓`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sélecteur type de filtre */}
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full md:w-[180px]">
              <SelectValue placeholder="Type de filtre" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Par jour</SelectItem>
              <SelectItem value="month">Par mois</SelectItem>
              <SelectItem value="range">Plage de jours</SelectItem>
            </SelectContent>
          </Select>

          {/* Sélecteur période - change selon le filtre */}
          {filterType === "day" && (
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Jour" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Aujourd'hui</SelectItem>
                <SelectItem value="yesterday">Hier</SelectItem>
              </SelectContent>
            </Select>
          )}

          {filterType === "month" && (
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Mois" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2025-01">Janvier 2025</SelectItem>
                <SelectItem value="2024-12">Décembre 2024</SelectItem>
                <SelectItem value="2024-11">Novembre 2024</SelectItem>
                <SelectItem value="2024-10">Octobre 2024</SelectItem>
                <SelectItem value="2024-09">Septembre 2024</SelectItem>
                <SelectItem value="2024-08">Août 2024</SelectItem>
              </SelectContent>
            </Select>
          )}

          {filterType === "range" && (
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder="Période" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 derniers jours</SelectItem>
                <SelectItem value="30">30 derniers jours</SelectItem>
                <SelectItem value="90">90 derniers jours</SelectItem>
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Cartes stats en temps réel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
        <Card className={vercelStats?.totalVisits !== undefined ? "border-blue-200 bg-blue-50" : ""}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Vues totales
              {vercelStats?.totalVisits !== undefined && <span className="text-xs text-blue-600 ml-1">(Vercel)</span>}
            </CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold transition-all duration-300">{displayTotalViews}</p>
            {vercelStats?.totalVisits !== undefined && (
              <p className="text-xs text-muted-foreground mt-1">depuis Vercel Web Analytics</p>
            )}
          </CardContent>
        </Card>
        <Card className={vercelStats?.onlineUsers !== undefined ? "border-green-200 bg-green-50" : ""}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              En ligne
              {vercelStats?.onlineUsers !== undefined && <span className="text-xs text-green-600 ml-1">(live)</span>}
            </CardTitle>
            <MousePointerClick className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold transition-all duration-300">
              {vercelStats?.onlineUsers !== undefined ? vercelStats.onlineUsers : 0}
            </p>
            {vercelStats?.onlineUsers !== undefined && (
              <p className="text-xs text-muted-foreground mt-1">utilisateurs actifs (5 min)</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Commandes</CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold transition-all duration-300">{orderStats.orderCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Taux conversion</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold transition-all duration-300">{conversionRate}%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Chiffre d'affaires</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold transition-all duration-300">{orderStats.totalRevenue.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Marge nette</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold transition-all duration-300">
              {displayMargin.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })}
            </p>
            {orderStats.totalMargin === 0 && (
              <p className="text-xs text-muted-foreground mt-1">33% du CA</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Données Vercel Web Analytics si mappées */}
      {vercelStats && vercelProjectId && (
        <div className="mt-8">
          <h3 className="text-lg font-semibold mb-4">Web Analytics - Détails du Shop</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Utilisateurs en ligne */}
            {vercelStats.onlineUsers !== undefined && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium"> En ligne maintenant</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold transition-all duration-300">
                    {vercelStats.onlineUsers}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Sessions uniques */}
            {vercelStats.uniqueSessions !== undefined && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium"> Sessions uniques</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold transition-all duration-300">
                    {vercelStats.uniqueSessions}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Taux de rebond */}
            {vercelStats.bounceRate !== undefined && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium"> Taux rebond</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold transition-all duration-300">
                    {typeof vercelStats.bounceRate === 'number' 
                      ? `${vercelStats.bounceRate.toFixed(2)}%` 
                      : vercelStats.bounceRate}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Pages populaires */}
            {vercelStats.topPaths && Array.isArray(vercelStats.topPaths) && vercelStats.topPaths.length > 0 && (
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Pages populaires</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {vercelStats.topPaths.slice(0, 3).map((path: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span className="truncate">{path.path}</span>
                        <span className="font-semibold text-blue-600">{path.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Pays populaires */}
            {vercelStats.topCountries && Array.isArray(vercelStats.topCountries) && vercelStats.topCountries.length > 0 && (
              <Card className="lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium">Visiteurs par pays</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1">
                    {vercelStats.topCountries.slice(0, 3).map((country: any, idx: number) => (
                      <div key={idx} className="flex justify-between text-sm">
                        <span>{country.country}</span>
                        <span className="font-semibold text-green-600">{country.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

        {/* Zone de graphique - Utilise les données locales de shop_stats */}
        <div className="mt-8">
          <Card>
            {/* <CardHeader>
              <CardTitle className="text-sm text-muted-foreground">Visites totales</CardTitle>
            </CardHeader> */}
            {/* <CardContent>
              <VisitsChart />
            </CardContent> */}
          </Card>
        </div>
      </section>
    );
  }