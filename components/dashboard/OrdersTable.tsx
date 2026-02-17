// 📁 components/dashboard/OrdersTable.tsx
"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Database } from "@/types/supabase.types";

type Order = Database["public"]["Tables"]["orders"]["Row"];

interface OrdersTableProps {
  orders: Order[];
}

export default function OrdersTable({ orders }: OrdersTableProps) {
  // Si la liste est vide, on affiche juste un message
  if (!orders || orders.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        Aucune commande trouvée.
      </div>
    );
  }

  // Fonction pour télécharger le CSV
  const downloadCSV = () => {
    // Récupère toutes les clés (colonnes) du premier objet
    const header = Object.keys(orders[0]);

    // Transforme chaque objet en ligne CSV
    const csvRows = [
      header.join(","), // ligne d’en‐têtes
      ...orders.map((order) => {
        return header
          .map((fieldName) => {
            const cell = order[fieldName as keyof Order];
            // Passe la valeur en string, en échappant les guillemets
            const cellString =
              cell === null || cell === undefined
                ? ""
                : String(cell).replace(/"/g, '""');
            // Si la valeur contient des virgules ou guillemets, on ajoute des guillemets autour
            return cellString.includes(",") || cellString.includes('"')
              ? `"${cellString}"`
              : cellString;
          })
          .join(",");
      }),
    ].join("\n");

    // Création d’un Blob et déclenchement du téléchargement
    const blob = new Blob([csvRows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orders_export.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Bouton d’export CSV */}
      <div className="flex justify-start">
        <Button variant="outline" onClick={downloadCSV}>
          Exporter (CSV)
        </Button>
      </div>

      {/* Card enveloppante */}
      <Card className="overflow-auto">
        <table className="min-w-full table-fixed border-collapse">
          <thead className="bg-card">
            <tr>
              {Object.keys(orders[0]).map((col) => (
                <th
                  key={col}
                  className="sticky top-0 z-10 border-b border-border px-3 py-2 text-left text-sm font-semibold text-foreground bg-card"
                >
                  {col.replace(/_/g, " ").toUpperCase()}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="bg-background divide-y divide-border">
            {orders.map((order, rowIndex) => (
              <tr
                key={order.id || rowIndex}
                className="hover:bg-muted transition-colors"
              >
                {Object.keys(order).map((fieldName, colIndex) => (
                  <td
                    key={`${rowIndex}-${colIndex}`}
                    className="whitespace-nowrap px-3 py-2 text-sm text-foreground"
                  >
                    {String(order[fieldName as keyof Order] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
