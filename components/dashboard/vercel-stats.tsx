// components/dashboard/vercel-stats.tsx
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Users, Eye, AlertCircle } from 'lucide-react';

interface PeakDay {
  date: string;
  count: number;
}

interface RecentEvent {
  timestamp: string;
  path: string;
  country: string;
}

interface TopPath {
  path: string;
  count: number;
}

interface VercelStatsProps {
  projectId?: string;
}

interface StatsState {
  totalVisits: number;
  onlineUsers: number;
  uniqueSessions: number;
  averagePerDay: number;
  bounceRate: number;
  peakDay: PeakDay | null;
  recentEvents: RecentEvent[];
  topPaths: TopPath[];
  initialLoad: boolean;
  error: string | null;
}

export function VercelStats({ projectId }: VercelStatsProps) {
  const [stats, setStats] = useState<StatsState>({
    totalVisits: 0,
    onlineUsers: 0,
    uniqueSessions: 0,
    averagePerDay: 0,
    bounceRate: 0,
    peakDay: null,
    recentEvents: [],
    topPaths: [],
    initialLoad: true,
    error: null,
  });

  useEffect(() => {
    if (!projectId || projectId.trim() === '') {
      console.log('⚠️ VercelStats: No projectId provided');
      setStats(prev => ({ ...prev, initialLoad: false }));
      return;
    }

    const fetchStats = async () => {
      try {
        console.log(`🔄 VercelStats: Fetching analytics for project: ${projectId}`);
        const res = await fetch(`/api/vercel/analytics?projectId=${encodeURIComponent(projectId)}`, {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache',
          },
        });
        const data = await res.json();

        console.log(`📊 VercelStats: Received response`, {
          status: res.status,
          ok: res.ok,
          hasError: !!data.error,
          totalVisits: data.totalVisits,
          onlineUsers: data.onlineUsers,
        });

        if (!res.ok || data.error) {
          throw new Error(data.error || 'Failed to fetch analytics');
        }

        // Guard: ensure visits is an array
        const visits = Array.isArray(data.visits) ? data.visits : [];
        const totalVisits = data.totalVisits || visits.reduce((sum: number, v: any) => sum + v.count, 0);
        const averagePerDay = visits.length > 0 ? Math.round(totalVisits / visits.length) : 0;
        
        let peakDay: PeakDay | null = null;
        if (visits.length > 0) {
          peakDay = visits.reduce((max: PeakDay, v: PeakDay) => v.count > max.count ? v : max);
        }

        // Calculate bounce rate: (single-page sessions) / (total sessions) * 100
        const bounceRate = data.bounceRate ?? 0;

        console.log(`✅ VercelStats: Updated stats`, {
          totalVisits,
          onlineUsers: data.onlineUsers || 0,
          uniqueSessions: data.uniqueSessions || 0,
          bounceRate,
          topPathsCount: data.topPaths?.length || 0,
        });

        setStats(prev => ({
          ...prev,
          totalVisits,
          onlineUsers: data.onlineUsers || 0,
          uniqueSessions: data.uniqueSessions || 0,
          averagePerDay,
          bounceRate,
          peakDay,
          recentEvents: data.recentEvents || [],
          topPaths: data.topPaths || [],
          initialLoad: false,
          error: null,
        }));
      } catch (error: any) {
        console.error('❌ VercelStats: Error fetching stats:', error);
        setStats(prev => ({
          ...prev,
          initialLoad: false,
          error: error.message || 'Impossible de charger les statistiques',
        }));
      }
    };

    // Initial fetch
    fetchStats();

    // Setup polling every 10 seconds for realtime updates
    console.log(`⏰ VercelStats: Setting up 10s polling for project ${projectId}`);
    const interval = setInterval(fetchStats, 10000);

    // Cleanup interval on unmount
    return () => {
      console.log(`🛑 VercelStats: Cleaning up interval for project ${projectId}`);
      clearInterval(interval);
    };
  }, [projectId]);

  if (stats.initialLoad && !projectId) {
    return null;
  }

  if (stats.initialLoad) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">-</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-gray-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Visites */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Eye className="w-4 h-4" />
            Total visites
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600 transition-all duration-300">
            {stats.totalVisits.toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Depuis Vercel
          </p>
        </CardContent>
      </Card>

      {/* Utilisateurs en ligne */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Users className="w-4 h-4" />
            En ligne maintenant
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold transition-all duration-300 ${stats.onlineUsers > 0 ? 'text-green-600' : 'text-gray-400'}`}>
            {stats.onlineUsers}
          </div>
          {stats.onlineUsers > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-muted-foreground">actif</span>
            </div>
          )}
          {stats.onlineUsers === 0 && (
            <p className="text-xs text-muted-foreground mt-1">
              Aucun visiteur
            </p>
          )}
        </CardContent>
      </Card>

      {/* Moyenne par jour */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Moyenne/jour
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600 transition-all duration-300">
            {stats.averagePerDay.toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            visites par jour
          </p>
        </CardContent>
      </Card>

      {/* Bounce Rate */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Taux de rebond
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div 
            className="text-2xl font-bold transition-all duration-300"
            style={{
              color: stats.bounceRate < 40 ? '#16a34a' : stats.bounceRate < 60 ? '#ca8a04' : '#dc2626'
            }}
          >
            {stats.bounceRate.toFixed(1)}%
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.bounceRate < 40 ? 'Excellent' : stats.bounceRate < 60 ? 'Moyen' : 'À améliorer'}
          </p>
        </CardContent>
      </Card>

      {/* Sessions uniques */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Users className="w-4 h-4" />
            Sessions uniques
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-indigo-600 transition-all duration-300">
            {stats.uniqueSessions.toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Toutes les visites
          </p>
        </CardContent>
      </Card>

      {/* Top Pages */}
      {stats.topPaths.length > 0 && (
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pages populaires (24h)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {stats.topPaths.slice(0, 5).map((item, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span className="truncate max-w-[200px]" title={item.path}>
                    {item.path}
                  </span>
                  <span className="font-semibold text-blue-600">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Derniers événements */}
      {stats.recentEvents.length > 0 && (
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Derniers événements
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[200px] overflow-y-auto">
              {stats.recentEvents.slice(0, 10).map((event, i) => {
                const timeAgo = Math.floor((Date.now() - new Date(event.timestamp).getTime()) / 1000);
                const timeStr = timeAgo < 60 
                  ? `${timeAgo}s` 
                  : timeAgo < 3600 
                  ? `${Math.floor(timeAgo / 60)}m` 
                  : `${Math.floor(timeAgo / 3600)}h`;

                return (
                  <div key={i} className="flex items-center justify-between text-xs border-b pb-1">
                    <span className="truncate max-w-[150px]" title={event.path}>
                      {event.path}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{event.country}</span>
                      <span className="text-green-600 font-mono">{timeStr}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Message d'erreur */}
      {stats.error && (
        <Card className="md:col-span-2 lg:col-span-4 border-amber-200 bg-amber-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Avertissement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-amber-800">{stats.error}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
