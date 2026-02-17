"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import type { Database } from "@/types/supabase.types";

export function ImportProductForm() {
  const supabase = createClientComponentClient<Database>();

  const [url, setUrl] = useState("");
  const [shopId, setShopId] = useState<string | null>(null);
  const [shops, setShops] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingShops, setLoadingShops] = useState(true);

  useEffect(() => {
    async function fetchShops() {
      const { data, error } = await supabase
        .from("shops")
        .select("id, name")
        .order("created_at", { ascending: true });

      if (error) {
        toast.error("Erreur lors du chargement des boutiques");
        return;
      }

      setShops(data || []);
      if (data && data.length > 0) {
        setShopId(data[0].id);
      }
      setLoadingShops(false);
    }

    fetchShops();
  }, [supabase]);

  async function handleImport() {
    if (!url || !shopId) return toast.error("Merci de saisir une URL et de sélectionner une boutique.");
    setLoading(true);
    try {
      const res = await fetch("/api/scrape-any", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, shop_id: shopId })
      });

      const { product, error } = await res.json();
      if (!res.ok || error) throw new Error(error || "Erreur lors de l'import");

      // Insertion dans Supabase
      const { error: insertError } = await supabase.from("products").insert({
        name: product.name,
        description: product.description || "",
        price: product.price || 0,
        old_price: product.old_price || 0,
        stock: product.stock ?? 10,
        image_url: product.image_url || null,
        is_active: true,
        shop_id: shopId
      });

      if (insertError) {
        throw new Error("Erreur lors de l'enregistrement dans la base");
      }

      toast.success(`✅ Produit importé : ${product.name}`);
      setUrl("");
    } catch (err: any) {
      toast.error(err.message || "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-start gap-4 mt-4">
      <Input
        placeholder="https://www.exemple.com/produit"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        className="flex-1"
      />
      <select
        value={shopId ?? ""}
        onChange={(e) => setShopId(e.target.value)}
        className="border border-input rounded-md px-3 py-2 text-sm"
        disabled={loadingShops}
      >
        {loadingShops && <option>Chargement...</option>}
        {shops.map((shop) => (
          <option key={shop.id} value={shop.id}>
            {shop.name}
          </option>
        ))}
      </select>
      <Button onClick={handleImport} disabled={loading || loadingShops}>
        {loading ? "Import..." : "Importer"}
      </Button>
    </div>
  );
}
