// components/dashboard/realtime-chart.tsx (EXEMPLE - Non utilisé actuellement)
// Composant exemple pour afficher un graphique temps réel avec visits_per_minute()
// Nécessite: npm install recharts

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity } from 'lucide-react';

interface RealtimeChartProps {
  projectId: string;
  minutes?: number; // Fenêtre de temps (défaut: 60 min)
  refreshInterval?: number; // Intervalle de rafraîchissement en ms (défaut: 30s)
}

interface DataPoint {
  time: string; // Heure formatée (ex: "10:35")
  pageviews: number;
}

export function RealtimeChart({ 
  projectId, 
  minutes = 60,
  refreshInterval = 30000 
}: RealtimeChartProps) {
  const [data, setData] = useState<DataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setError(null);
        const res = await fetch(
          `/api/vercel/analytics/realtime?projectId=${encodeURIComponent(projectId)}&minutes=${minutes}`
        );
        
        if (!res.ok) {
          throw new Error('Failed to fetch realtime data');
        }

        const result = await res.json();
        
        // Transform data for chart
        const chartData = (result.visits || []).map((item: any) => ({
          time: new Date(item.bucket).toLocaleTimeString('fr-FR', { 
            hour: '2-digit', 
            minute: '2-digit' 
          }),
          pageviews: item.pageviews,
        }));

        setData(chartData);
        setLoading(false);
      } catch (err: any) {
        console.error('Error fetching realtime chart data:', err);
        setError(err.message || 'Erreur de chargement');
        setLoading(false);
      }
    };

    // Initial fetch
    fetchData();

    // Setup polling
    const interval = setInterval(fetchData, refreshInterval);

    return () => clearInterval(interval);
  }, [projectId, minutes, refreshInterval]);

  if (!projectId) {
    return null;
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Trafic en temps réel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <div className="animate-pulse text-muted-foreground">
              Chargement...
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Activity className="w-4 h-4" />
            Trafic en temps réel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 flex items-center justify-center">
            <p className="text-sm text-red-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalViews = data.reduce((sum, d) => sum + d.pageviews, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Activity className="w-4 h-4" />
          Trafic en temps réel
          <span className="ml-auto text-xs font-normal text-muted-foreground">
            {totalViews} vues ({minutes} min)
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-64 flex items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Aucune donnée disponible
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis 
                dataKey="time" 
                stroke="#888888"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#888888"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '6px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="pageviews"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: '#3b82f6', r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Actualisation automatique toutes les {refreshInterval / 1000}s
        </p>
      </CardContent>
    </Card>
  );
}
