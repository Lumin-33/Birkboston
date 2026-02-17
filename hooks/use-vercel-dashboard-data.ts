/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export function useVercelDashboardData(projectId?: string, dateRange?: { from?: Date; to?: Date }) {
  const [data, setData] = useState({
    visits: [] as { date: string; count: number }[],
    totalVisits: 0,
    onlineUsers: 0,
    loading: true,
    error: null as string | null,
  });

  useEffect(() => {
    const fetchVercelData = async () => {
      // Si pas de projectId, retourner les données locales de la base
      if (!projectId || projectId.trim() === "") {
        try {
          const visitsRes = await supabase
            .from("shop_stats")
            .select("date, views")
            .order("date", { ascending: true });

          const visitsMap = new Map<string, number>();
          visitsRes.data?.forEach((row: any) => {
            visitsMap.set(row.date, (visitsMap.get(row.date) ?? 0) + (row.views ?? 0));
          });

          let visits = Array.from(visitsMap.entries()).map(([date, count]) => ({
            date,
            count,
          }));

          // Appliquer le filtre de dates si présent
          if (dateRange?.from || dateRange?.to) {
            visits = filterByDateRange(visits, dateRange);
          }

          setData({
            visits,
            totalVisits: visits.reduce((sum, v) => sum + v.count, 0),
            onlineUsers: 0,
            loading: false,
            error: null,
          });
        } catch (error: any) {
          console.error("Error fetching local stats:", error);
          setData((prev) => ({
            ...prev,
            loading: false,
            error: "Erreur lors de la récupération des statistiques locales",
          }));
        }
        return;
      }

      try {
        setData((prev) => ({ ...prev, loading: true, error: null }));
        
        // Récupérer les données analytics (Drain Vercel via Supabase)
        const params = new URLSearchParams({ projectId: projectId });
        if (dateRange?.from) {
          const y = dateRange.from.getFullYear();
          const m = String(dateRange.from.getMonth() + 1).padStart(2, '0');
          const d = String(dateRange.from.getDate()).padStart(2, '0');
          params.set('from', `${y}-${m}-${d}`);
        }
        if (dateRange?.to) {
          const y = dateRange.to.getFullYear();
          const m = String(dateRange.to.getMonth() + 1).padStart(2, '0');
          const d = String(dateRange.to.getDate()).padStart(2, '0');
          params.set('to', `${y}-${m}-${d}`);
        }

        const apiRes = await fetch(
          `/api/vercel/analytics?${params.toString()}`,
          { cache: "no-store" }
        );
        const apiData = await apiRes.json();

        const visits = apiData?.visits || [];
        const totalVisits = apiData?.totalVisits || 0;
        const source = apiData?.source || 'unknown';

        console.log(`✅ Analytics [${projectId}]: ${visits.length} jours, ${totalVisits} visites (source: ${source})`);

        setData({
          visits,
          totalVisits,
          onlineUsers: apiData?.onlineUsers || 0,
          loading: false,
          error: null,
        });
      } catch (error: any) {
        console.error("Error fetching analytics data:", error);
        
        // Fallback sur les données locales en cas d'erreur
        try {
          const visitsRes = await supabase
            .from("shop_stats")
            .select("date, views")
            .order("date", { ascending: true });

          const visitsMap = new Map<string, number>();
          visitsRes.data?.forEach((row: any) => {
            visitsMap.set(row.date, (visitsMap.get(row.date) ?? 0) + (row.views ?? 0));
          });

          let visits = Array.from(visitsMap.entries()).map(([date, count]) => ({
            date,
            count,
          }));

          // Appliquer le filtre de dates si présent
          if (dateRange?.from || dateRange?.to) {
            visits = filterByDateRange(visits, dateRange);
          }

          setData({
            visits,
            totalVisits: visits.reduce((sum, v) => sum + v.count, 0),
            onlineUsers: 0,
            loading: false,
            error: "Vercel non disponible, données locales affichées",
          });
        } catch (fallbackError: any) {
          setData((prev) => ({
            ...prev,
            loading: false,
            error: "Impossible de charger les statistiques",
          }));
        }
      }
    };

    fetchVercelData();
  }, [projectId, dateRange]);

  return data;
}

// Fonction utilitaire pour filtrer par plage de dates
function filterByDateRange(
  visits: { date: string; count: number }[],
  dateRange: { from?: Date; to?: Date }
): { date: string; count: number }[] {
  return visits.filter((visit) => {
    const visitDate = new Date(visit.date);
    
    if (dateRange.from && visitDate < dateRange.from) return false;
    if (dateRange.to) {
      const toDate = new Date(dateRange.to);
      toDate.setHours(23, 59, 59, 999);
      if (visitDate > toDate) return false;
    }
    
    return true;
  });
}
