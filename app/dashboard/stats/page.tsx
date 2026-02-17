/* eslint-disable @typescript-eslint/no-explicit-any */
// app/dashboard/stats/page.tsx
"use client";

import { useEffect, useState } from "react";
import { Bar, Pie } from "react-chartjs-2";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(utc);
dayjs.extend(timezone);

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export default function StatsPage() {
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/dashboard/stats", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));

        if (!res.ok || data?.success === false) {
          if (res.status === 403) throw new Error("Accès refusé (droits stats manquants).");
          if (res.status === 401) throw new Error("Session expirée. Reconnecte-toi.");
          throw new Error(data?.error || "Impossible de charger les stats");
        }

        if (!cancelled) setStats(data.stats);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "Erreur");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-white border rounded-lg p-4 shadow">
          <h1 className="text-xl font-bold mb-2">Statistiques</h1>
          <p className="text-red-600 font-semibold">{error}</p>
        </div>
      </div>
    );
  }

  if (!stats) return <div className="p-6">Chargement...</div>;

  // --- Export CSV ---
  const handleExportCSV = () => {
    const csv = typeof stats.csv === "string" ? stats.csv : "day,revenue,orders\n";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stats_ca_journalier_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // --- Pie (si dispo) ---
  const pieRows = Array.isArray(stats.caByShopChart) ? stats.caByShopChart : [];
  const pieData = {
    labels: pieRows.map((c: any) => c.label),
    datasets: [
      {
        label: "CA par boutique (€)",
        data: pieRows.map((c: any) => c.value),
        backgroundColor: [
          "#6366f1",
          "#10b981",
          "#f59e0b",
          "#8b5cf6",
          "#ef4444",
          "#eab308",
          "#06b6d4",
          "#a21caf",
          "#ea580c",
          "#3b82f6",
        ],
      },
    ],
  };

  // --- Bar 7 jours ---
  const history = Array.isArray(stats.revenueHistory) ? stats.revenueHistory : [];
  const last7 = history.slice(-7);

  const barData = {
    labels: last7.map((d: any) => dayjs(d.day).tz("Europe/Paris").format("DD/MM")),
    datasets: [
      {
        label: "CA journalier (€)",
        data: last7.map((d: any) => d.revenue),
        backgroundColor: "#10b981",
      },
      {
        label: "Commandes",
        data: last7.map((d: any) => d.orders),
        backgroundColor: "#3b82f6",
      },
    ],
  };

  return (
    <div className="p-6 space-y-8">
      <h1 className="text-2xl font-bold mb-6">📊 Statistiques</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Total commandes" value={stats.totalOrders ?? 0} />
        <StatCard
          label="CA total"
          value={(stats.totalRevenue ?? 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
        />
        <StatCard label="Panier moyen" value={`${Number(stats.averageOrderAmount ?? 0).toFixed(2)} €`} />
        <StatCard label="Clients uniques" value={stats.totalCustomers ?? 0} />
        <StatCard label="Produits vendus" value={stats.totalItemsSold ?? 0} />
        <StatCard
          label="CA du jour"
          value={(stats.revenueToday ?? 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
          highlight
        />
        <StatCard label="Commandes du jour" value={stats.ordersToday ?? 0} highlight />
        <StatCard
          label="CA semaine"
          value={(stats.revenueThisWeek ?? 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" })}
        />
        <StatCard label="Commandes semaine" value={stats.ordersThisWeek ?? 0} />
        <StatCard label="CA/jour moyen" value={`${Number(stats.averageRevenuePerDay ?? 0).toFixed(2)} €`} />
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start justify-center w-full">
        {/* Pie */}
        <div className="bg-white rounded-lg shadow p-6 flex-1 flex justify-center items-center">
          <div className="w-full max-w-[350px]">
            <h2 className="text-lg font-semibold mb-4 text-center">
              Répartition du CA par boutique
            </h2>

            {pieRows.length === 0 ? (
              <div className="text-sm text-gray-500 text-center">
                Répartition non disponible (compte non global / stats shop-scopées).
              </div>
            ) : (
              <Pie
                data={pieData}
                options={{
                  plugins: { legend: { position: "bottom" } },
                }}
                height={140}
              />
            )}
          </div>
        </div>

        {/* Bar */}
        <div className="bg-white rounded-lg shadow p-6 flex-1 flex justify-center items-center">
          <div className="w-full max-w-[420px]">
            <h2 className="text-lg font-semibold mb-4 text-center">
              CA et commandes sur 7 jours
            </h2>

            <Bar
              data={barData}
              options={{
                responsive: true,
                plugins: { legend: { display: true }, title: { display: false } },
                scales: { y: { beginAtZero: true } },
              }}
              height={690}
              width={820}
            />
          </div>
        </div>
      </div>

      <div className="mt-8">
        <button
          className="px-4 py-2 bg-black text-white rounded hover:bg-gray-800"
          onClick={handleExportCSV}
        >
          Exporter l’historique
        </button>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div className={`bg-white rounded-lg shadow p-4 ${highlight ? "border-2 border-green-500" : ""}`}>
      <h2 className="text-sm text-muted-foreground">{label}</h2>
      <p className="text-xl font-semibold">{value}</p>
    </div>
  );
}
