"use client";

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { Card, CardHeader, CardContent, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import Link from "next/link";

type SuppliersOverviewProps = {
  adminMode?: boolean;
};

export function SuppliersOverview({ adminMode = false }: SuppliersOverviewProps) {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchSuppliers();
    // eslint-disable-next-line
  }, []);

  async function fetchSuppliers() {
    setLoading(true);
    // PATCH : select uniquement les colonnes existantes
    const { data, error } = await supabase
      .from("suppliers")
      .select(
        adminMode
          ? "id, name, email, created_at, shops(id)"
          : "id, name, email, shops(id)"
      )
      .order("created_at", { ascending: false });
    setSuppliers(data || []);
    setLoading(false);
  }

  // Filtrage live par nom/email
  const filteredSuppliers = suppliers.filter((supplier) => {
    const s = search.toLowerCase();
    return (
      supplier.name?.toLowerCase().includes(s) ||
      supplier.email?.toLowerCase().includes(s)
    );
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xl font-semibold">Fournisseurs</CardTitle>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Recherche fournisseur…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-[220px]"
          />
          <Button variant="outline" size="icon">
            <Search className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-8">Chargement…</div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Boutiques</TableHead>
                  {adminMode && <TableHead>Date création</TableHead>}
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSuppliers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={adminMode ? 5 : 4} className="text-center">Aucun fournisseur trouvé</TableCell>
                  </TableRow>
                ) : (
                  filteredSuppliers.map((supplier) => (
                    <TableRow key={supplier.id}>
                      <TableCell className="font-semibold">{supplier.name}</TableCell>
                      <TableCell>
                        <a
                          href={`mailto:${supplier.email}`}
                          className="text-blue-700 underline"
                        >
                          {supplier.email}
                        </a>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {supplier.shops?.length ?? 0} boutique{supplier.shops?.length > 1 ? "s" : ""}
                        </Badge>
                      </TableCell>
                      {adminMode && (
                        <TableCell>
                          {supplier.created_at
                            ? new Date(supplier.created_at).toLocaleDateString("fr-FR")
                            : "—"}
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="flex gap-2">
                          <Link
                            href={`/fr/dashboard/supplier/${supplier.id}`}
                            className="text-sm text-blue-700 underline"
                          >
                            Voir
                          </Link>
                          {/* Place tes boutons admin ici si besoin */}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
