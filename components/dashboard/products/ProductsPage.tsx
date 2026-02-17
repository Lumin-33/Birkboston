//components/dashboard/products/ProductsPage.tsx
"use client";
import { useState, useEffect } from "react";
import { Loader2, ImageOff, UploadCloud, Search, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ProductCard from "@/components/dashboard/products/ProductCard";
import ShopFilter from "@/components/dashboard/products/ShopFilter";
import ProductAddModal from "@/components/dashboard/products/ProductAddModal";

const LIMIT = 8;

export default function ProductsPage() {
  const [shops, setShops] = useState<any[]>([]);
  const [activeShop, setActiveShop] = useState("all");
  const [products, setProducts] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Ajout / Edition modal
  const [showModal, setShowModal] = useState(false);
  const [modalProduct, setModalProduct] = useState<any | null>(null);

  // Récupération des shops à l'init
  useEffect(() => {
    fetch("/api/shops")
      .then((r) => r.json())
      .then(setShops);
    const saved = sessionStorage.getItem("dashboard_shop") || localStorage.getItem("dashboard_shop");
    if (saved) setActiveShop(saved);
  }, []);

  // Persistance du filtre boutique
  useEffect(() => {
    sessionStorage.setItem("dashboard_shop", activeShop);
    localStorage.setItem("dashboard_shop", activeShop);
    setPage(1);
  }, [activeShop]);

  // Fetch produits (filtré, paginé, search)
  useEffect(() => {
    setLoading(true);
    fetch(
      `/api/products?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}&shopId=${activeShop}`
    )
      .then((r) => r.json())
      .then(({ data, total }) => {
        setProducts(data || []);
        setTotal(total || 0);
        setLoading(false);
        // Si page trop haute (par ex. après filtre), on recale à page 1
        if (data && data.length === 0 && page > 1) {
          setPage(1);
        }
      })
      .catch(() => {
        setProducts([]);
        setTotal(0);
        setLoading(false);
      });
  }, [activeShop, search, page]);

  // Rafraîchir après ajout/modif/suppression produit
  const refreshProducts = () => {
    fetch(
      `/api/products?page=${page}&limit=${LIMIT}&search=${encodeURIComponent(search)}&shopId=${activeShop}`
    )
      .then((r) => r.json())
      .then(({ data, total }) => {
        setProducts(data || []);
        setTotal(total || 0);
      });
  };

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <section className="relative min-h-screen py-8 px-2 sm:px-8 bg-[#e6f7f0]">
      <div className="max-w-8xl mx-auto">
        {/* Header sticky */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 sticky top-0 z-20 bg-[#e6f7f0] bg-opacity-80 backdrop-blur-xl py-4 px-2 rounded-2xl">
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
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
            <Button
              variant="outline"
              className="rounded-full border-[#00c292] text-[#008060] font-bold bg-white hover:bg-[#e6f7f0] shadow"
              tabIndex={-1}
            >
              <Search />
            </Button>
            <Button
              className="ml-2 flex items-center gap-2 bg-[#00c292] hover:bg-[#008060] text-white font-bold rounded-full shadow px-5 py-2 text-lg transition-all"
              onClick={() => { setShowModal(true); setModalProduct(null); }}
            >
              <PlusCircle className="w-5 h-5" /> Ajouter un produit
            </Button>
          </div>
        </div>

        {/* Filtre boutiques */}
        <ShopFilter shops={shops} activeShop={activeShop} onSelect={id => { setActiveShop(id); setPage(1); }} />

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
                setProducts={setProducts}
                onEdit={() => { setShowModal(true); setModalProduct(product); }}
                onDelete={async (id: string) => {
                  const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
                  if (res.ok) refreshProducts();
                }}
              />
            ))
          )}
        </main>

        {/* Pagination */}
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
        <div className="text-center text-xs text-[#00c292] mt-2 opacity-80">
          {total} produit{total > 1 ? "s" : ""}
        </div>
      </div>

      {/* MODAL AJOUT / EDIT PRODUIT */}
      <ProductAddModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={() => { setShowModal(false); setModalProduct(null); refreshProducts(); }}
        initialData={modalProduct}
      />
    </section>
  );
}
