// components/supplier/SupplierDashboardClient.tsx
"use client";

import { useState } from "react";

export default function SupplierDashboardClient() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportCsv = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/supplier/orders/export");
      if (!res.ok) throw new Error("Erreur lors de l'export CSV");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "supplier_orders.csv";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Tableau de bord Fournisseur</h1>
      <button
        onClick={exportCsv}
        disabled={loading}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Export en cours..." : "Exporter les commandes CSV"}
      </button>
      {error && <p className="mt-4 text-red-600">{error}</p>}
    </div>
  );
}