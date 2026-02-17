'use client';

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import {
  Package2,
  TrendingUp,
  Clock,
  CheckCircle2
} from "lucide-react";

type Supplier = { id: string };
type Order = { status: string };

export default function SupplierDashboardClient() {
  const [stats, setStats] = useState({
    pendingOrders: 0,
    processingOrders: 0,
    completedOrders: 0,
    totalOrders: 0,
  });

  const supabase = createClientComponentClient();

  useEffect(() => {
    async function fetchStats() {
      const { data: supplier } = await supabase
        .from("suppliers")
        .select("id")
        .single<Supplier>();

      if (!supplier) return;

      const { data: orders } = await supabase
        .from("supplier_orders")
        .select("status")
        .eq("supplier_id", supplier.id) as { data: Order[] };

      setStats({
        pendingOrders: orders.filter((o) => o.status === "pending").length,
        processingOrders: orders.filter((o) => o.status === "processing").length,
        completedOrders: orders.filter((o) => o.status === "delivered").length,
        totalOrders: orders.length,
      });
    }

    fetchStats();
  }, []);

  const icons = {
    pending: <Clock className="h-4 w-4 text-muted-foreground" />,
    processing: <Package2 className="h-4 w-4 text-muted-foreground" />,
    delivered: <CheckCircle2 className="h-4 w-4 text-muted-foreground" />,
    total: <TrendingUp className="h-4 w-4 text-muted-foreground" />,
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Tableau de bord fournisseur</h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader className="flex justify-between pb-2"><CardTitle className="text-sm">En attente</CardTitle>{icons.pending}</CardHeader><CardContent><div className="text-2xl font-bold">{stats.pendingOrders}</div></CardContent></Card>
        <Card><CardHeader className="flex justify-between pb-2"><CardTitle className="text-sm">Traitement</CardTitle>{icons.processing}</CardHeader><CardContent><div className="text-2xl font-bold">{stats.processingOrders}</div></CardContent></Card>
        <Card><CardHeader className="flex justify-between pb-2"><CardTitle className="text-sm">Livrées</CardTitle>{icons.delivered}</CardHeader><CardContent><div className="text-2xl font-bold">{stats.completedOrders}</div></CardContent></Card>
        <Card><CardHeader className="flex justify-between pb-2"><CardTitle className="text-sm">Total</CardTitle>{icons.total}</CardHeader><CardContent><div className="text-2xl font-bold">{stats.totalOrders}</div></CardContent></Card>
      </div>
    </div>
  );
}