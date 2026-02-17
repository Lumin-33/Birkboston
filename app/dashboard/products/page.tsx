"use client";
import { useState, useEffect } from "react";
import { Loader2, ImageOff, UploadCloud, Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProductCard from "@/components/dashboard/products/ProductCard";
import ShopFilter from "@/components/dashboard/products/ShopFilter";
import ProductAddModal from "@/components/dashboard/products/ProductAddModal";
import { toast } from "sonner";

const LIMIT = 6;

export default function ProductsPage() {
  const [shops, setShops] = useState<any[]>([]);
  const [activeShop, setActiveShop] = useState("all");
  const [products, setProducts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/shops").then(r => r.json()).then(setShops);
    const saved = sessionStorage.getItem("dashboard_shop") || localStorage.getItem("dashboard_shop");
    if (saved) setActiveShop(saved);
  }, []);

  useEffect(() => {
    sessionStorage.setItem("dashboard_shop", activeShop);
    localStorage.setItem("dashboard_shop", activeShop);
    setPage(1);
  }, [activeShop]);

  useEffect(() => {
    setLoading(true);
    fetch(
      `/api/products?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}&shopId=${activeShop}`
    )
      .then(r => r.json())
      .then(({ data, total }) => {
        setProducts(data || []);
        setTotal(total || 0);
        setLoading(false);
        if (data && data.length === 0 && page > 1) {
          setPage((prev) => Math.max(1, prev - 1));
        }
      })
      .catch(() => {
        setProducts([]); setTotal(0); setLoading(false);
      });
  }, [activeShop, search, page]);

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  // Gestion ajout/édition success
  const handleProductSaved = (updatedProduct?: any) => {
    setModalOpen(false);
    setEditingProduct(null);
    fetch(
      `/api/products?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}&shopId=${activeShop}`
    )
      .then(r => r.json())
      .then(({ data, total }) => {
        setProducts(data || []);
        setTotal(total || 0);
        toast.success(updatedProduct?.id ? "Produit modifié !" : "Produit ajouté !");
      });
  };

  return (
    <section className="relative min-h-screen py-8 px-4 sm:px-10 bg-[#e6f7f0]">
      <div className="max-w-8xl mx-auto">
        {/* Header sticky */}
        <div className="flex items-center justify-between mb-6 sticky top-0 z-20 bg-[#e6f7f0] bg-opacity-80 backdrop-blur-xl py-4 px-2 rounded-2xl">
          <div className="flex items-center gap-2">
            <UploadCloud className="text-[#00c292] w-7 h-7" />
            <h2 className="text-3xl font-extrabold text-[#008060] tracking-tight">Produits</h2>
          </div>
          <div className="flex items-center gap-3">
            <Input
              type="text"
              placeholder="Recherche produit, couleur, catégorie…"
              className="max-w-xs rounded-full border-[#c2eedb] bg-white/90 shadow-md focus:border-[#00c292]"
              value={search}
              onChange={e => { setPage(1); setSearch(e.target.value); }}
            />
            <Button variant="outline" className="rounded-full border-[#00c292] text-[#008060] font-bold bg-white hover:bg-[#e6f7f0] shadow"><Search /></Button>
          </div>
        </div>

        {/* Bouton flottant "Ajouter un produit" */}
        <Button
          onClick={() => { setEditingProduct(null); setModalOpen(true); }}
          className="fixed bottom-8 right-10 z-40 rounded-full bg-[#00c292] hover:bg-[#008060] text-white font-bold shadow-lg px-7 py-4 flex items-center gap-2 text-lg"
          style={{ boxShadow: "0 10px 24px #00c29233" }}
        >
          <Plus className="w-5 h-5" /> Ajouter un produit
        </Button>

        {/* Filtre boutiques */}
        <ShopFilter shops={shops} activeShop={activeShop} onSelect={setActiveShop} />

        <div className="flex gap-10">
          {/* Galerie produits élargie */}
          <main className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-x-16 gap-y-12">
            {loading ? (
              <div className="flex justify-center py-20 col-span-full">
                <Loader2 className="animate-spin w-10 h-10 text-[#00c292]" />
              </div>
            ) : products.length === 0 ? (
              <div className="text-center text-[#008060] py-20 col-span-full">
                <ImageOff className="mx-auto mb-4 w-12 h-12 opacity-60" />
                <p className="text-xl">Aucun produit trouvé.</p>
              </div>
            ) : (
              products.map((product, idx) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  idx={idx}
                  onEdit={(prod) => { setEditingProduct(prod); setModalOpen(true); }}
                  setProducts={setProducts}
                  onDelete={async (id: string) => {
                    const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
                    if (res.ok) fetch(
                      `/api/products?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}&shopId=${activeShop}`
                    ).then(r => r.json()).then(({ data, total }) => {
                      setProducts(data || []);
                      setTotal(total || 0);
                      toast.success("Produit supprimé !");
                    });
                  }}
                />
              ))
            )}
          </main>
        </div>

        {/* Pagination ergonomique */}
        <div className="flex justify-center mt-10 gap-4 items-center">
          <Button
            disabled={page === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full bg-white/90 border-[#c2eedb] text-[#008060] font-bold px-7 shadow"
          >
            Précédent
          </Button>
          <span className="text-[#008060] font-semibold text-lg">
            Page {page} / {totalPages}
          </span>
          <Button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-full bg-[#008060] hover:bg-[#00684a] text-white font-bold px-7 shadow"
          >
            Suivant
          </Button>
        </div>
      </div>

      {/* Modal add/edit */}
      <ProductAddModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingProduct(null); }}
        onSuccess={handleProductSaved}
        initialData={editingProduct}
      />
    </section>
  );
}
