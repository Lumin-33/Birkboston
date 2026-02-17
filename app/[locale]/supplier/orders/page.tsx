"use client";

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, FileDown } from "lucide-react";

import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type Order = {
  id: string;
  customer_name: string;
  total: number;
  items: any[];
};

type SupplierOrder = {
  id: string;
  status: string;
  created_at: string;
  order: Order;
};

export default function SupplierOrders() {
  const [orders, setOrders] = useState<SupplierOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = createClientComponentClient();

  useEffect(() => {
    async function fetchOrders() {
      const { data: supplier } = await supabase
        .from("suppliers")
        .select("id")
        .single();

      if (supplier) {
        const { data } = await supabase
          .from("supplier_orders")
          .select(`
            id,
            status,
            created_at,
            order:orders (
              id,
              customer_name,
              total,
              items
            )
          `)
          .eq("supplier_id", supplier.id)
          .order("created_at", { ascending: false });

        setOrders((data || []) as unknown as SupplierOrder[]);
      }

      setLoading(false);
    }

    fetchOrders();
  }, []);

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from("supplier_orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (!error) {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order
        )
      );
    }
  };

  function exportToExcel() {
    const rows = orders.map((o) => ({
      "ID Commande": o.order.id,
      Client: o.order.customer_name,
      Date: new Date(o.created_at).toLocaleDateString(),
      Montant: `${o.order.total.toFixed(2)} €`,
      Statut: o.status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Commandes");
    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([buffer], { type: "application/octet-stream" });
    saveAs(blob, "commandes.xlsx");
  }

  function exportToCSV() {
    const rows = [
      ["ID Commande", "Client", "Date", "Montant", "Statut"],
      ...orders.map((o) => [
        o.order.id,
        o.order.customer_name,
        new Date(o.created_at).toLocaleDateString(),
        `${o.order.total.toFixed(2)} €`,
        o.status,
      ]),
    ];

    const csv = rows.map((r) => r.join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    saveAs(blob, "commandes.csv");
  }

  function exportToPDF() {
    const doc = new jsPDF();
    const table = orders.map((o) => [
      o.order.id,
      o.order.customer_name,
      new Date(o.created_at).toLocaleDateString(),
      `${o.order.total.toFixed(2)} €`,
      o.status,
    ]);

    autoTable(doc, {
      head: [["ID", "Client", "Date", "Montant", "Statut"]],
      body: table,
    });

    doc.save("commandes.pdf");
  }

  if (loading) return <div>Chargement...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Commandes</h2>
          <p className="text-muted-foreground">Gérez vos commandes et leur statut</p>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button onClick={exportToExcel} variant="outline">
            Excel
          </Button>
          <Button onClick={exportToCSV} variant="outline">
            CSV
          </Button>
          <Button onClick={exportToPDF} variant="outline">
            PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Rechercher une commande..." className="pl-8" />
        </div>
        <Button variant="outline" className="sm:w-[140px]">
          <Filter className="mr-2 h-4 w-4" />
          Filtrer
        </Button>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID Commande</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>{order.order.id}</TableCell>
                <TableCell>{order.order.customer_name}</TableCell>
                <TableCell>
                  {new Date(order.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell>{order.order.total.toFixed(2)} €</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      order.status === "delivered"
                        ? "default"
                        : order.status === "processing"
                        ? "secondary"
                        : order.status === "pending"
                        ? "outline"
                        : "destructive"
                    }
                  >
                    {order.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Select
                    value={order.status}
                    onValueChange={(value) =>
                      updateOrderStatus(order.id, value)
                    }
                  >
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Changer le statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">En attente</SelectItem>
                      <SelectItem value="processing">En traitement</SelectItem>
                      <SelectItem value="shipped">Expédié</SelectItem>
                      <SelectItem value="delivered">Livré</SelectItem>
                      <SelectItem value="cancelled">Annulé</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
