/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase/client";

export function useDashboardData() {
  const [data, setData] = useState({
    revenue: 0,
    shops: 0,
    suppliers: 0,
    orders: 0,
    products: 0,
    visits: [] as { date: string; count: number }[],
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [
          revenueRes,
          shopsRes,
          suppliersRes,
          ordersRes,
          productsRes,
          visitsRes,
        ] = await Promise.all([
          supabase.from("orders").select("total").neq("status", "cancelled"),
          supabase.from("shops").select("*", { count: "exact", head: true }),
          supabase.from("suppliers").select("*", { count: "exact", head: true }),
          supabase.from("orders").select("*", { count: "exact", head: true }),
          supabase.from("products").select("*", { count: "exact", head: true }),
          supabase.from("shop_stats").select("date, views").order("date", { ascending: true }),
        ]);

        const revenue =
          revenueRes.data?.reduce((acc, item: any) => acc + (item?.total ?? 0), 0) ?? 0;

        const visitsMap = new Map<string, number>();
        visitsRes.data?.forEach((row: any) => {
          visitsMap.set(row.date, (visitsMap.get(row.date) ?? 0) + (row.views ?? 0));
        });

        setData({
          revenue,
          shops: shopsRes.count ?? 0,
          suppliers: suppliersRes.count ?? 0,
          orders: ordersRes.count ?? 0,
          products: productsRes.count ?? 0,
          visits: Array.from(visitsMap.entries()).map(([date, count]) => ({ date, count })),
        });
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        // Garder les données par défaut en cas d'erreur
      }
    };

    fetchData();
  }, []);

  return data;
}