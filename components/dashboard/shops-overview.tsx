/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import Link from "next/link";

type ShopsOverviewProps = { adminMode?: boolean };
type ShopOrderStats = {
  shop_id: string;
  order_count: number;
  total_sales: number;
};

export function ShopsOverview({ adminMode = false }: ShopsOverviewProps) {
  const [shops, setShops] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [orderStats, setOrderStats] = useState<ShopOrderStats[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const supabase = createClientComponentClient();
  const locale = usePathname().split("/")[1] || "fr";

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data: shopsData } = await supabase
        .from("shops")
        .select("id,name,slug,custom_domain,created_at,supplier_id")
        .order("created_at", { ascending: false });
      const { data: suppliersData } = await supabase
        .from("suppliers")
        .select("id,name,email");
      const { data: statsData } = await supabase
        .from("orders")
        .select("shop_id,total");

      const statsMap: Record<
        string,
        { order_count: number; total_sales: number }
      > = {};
      (statsData || []).forEach((o: any) => {
        if (!statsMap[o.shop_id])
          statsMap[o.shop_id] = { order_count: 0, total_sales: 0 };
        statsMap[o.shop_id].order_count++;
        statsMap[o.shop_id].total_sales += Number(o.total || 0);
      });

      setShops(shopsData || []);
      setSuppliers(suppliersData || []);
      setOrderStats(
        Object.entries(statsMap).map(([shop_id, stats]) => ({
          shop_id,
          ...stats,
        }))
      );
      setLoading(false);
    })();
  }, [supabase]);

  const filtered = shops.filter((s) =>
    [s.name, s.slug, s.custom_domain]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const getSupplier = (id: string) =>
    suppliers.find((s) => s.id === id) || {};
  const getStat = (id: string) =>
    orderStats.find((st) => st.shop_id === id) || {
      order_count: 0,
      total_sales: 0,
    };

  return (
    <Card>
      <CardHeader className="flex justify-between items-center">
        <CardTitle>Boutiques</CardTitle>
        <div className="flex gap-2">
          <Input
            placeholder="Recherche…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          <Button variant="outline" size="icon">
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="py-8 text-center">Chargement…</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Slug</TableHead>
                  <TableHead>Domaine</TableHead>
                  <TableHead>Cmdes</TableHead>
                  <TableHead>CA</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  {adminMode && <TableHead>Email</TableHead>}
                  <TableHead>Créée le</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={adminMode ? 9 : 8}
                      className="text-center"
                    >
                      Aucune boutique
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((shop) => {
                    const stat = getStat(shop.id);
                    const sup = getSupplier(shop.supplier_id);
                    return (
                      <TableRow key={shop.id}>
                        <TableCell className="font-semibold">
                          {shop.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{shop.slug}</Badge>
                        </TableCell>
                        <TableCell>
                          {shop.custom_domain ? (
                            <a
                              href={`https://${shop.custom_domain}`}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-blue-600"
                            >
                              {shop.custom_domain}
                            </a>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{stat.order_count}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {stat.total_sales.toLocaleString("fr-FR", {
                              style: "currency",
                              currency: "EUR",
                            })}
                          </Badge>
                        </TableCell>
                        <TableCell>{sup.name || "—"}</TableCell>
                        {adminMode && <TableCell>{sup.email || "—"}</TableCell>}
                        <TableCell>
                          {shop.created_at
                            ? new Date(shop.created_at).toLocaleDateString(
                                "fr-FR"
                              )
                            : "—"}
                        </TableCell>
                        <TableCell className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              window.open(
                                `/${locale}/preview/${shop.slug}`,
                                "_blank"
                              )
                            }
                          >
                            👁️ Aperçu local
                          </Button>
                          <Link
                            href={`/dashboard/shops/${shop.slug}/edit`}
                            className="underline text-blue-700"
                          >
                            Modifier
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
);
}
