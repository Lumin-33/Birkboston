"use client";

import { useState } from "react";
import { Product } from "@/types/product";
import { formatPrice } from "@/lib/products";
import { Dialog } from "@headlessui/react";

type ProductsOverviewProps = {
  products: Product[];
  onToggleFlash?: (id: string, value: boolean) => void;
  onUpdateFlashEnd?: (id: string, flash_ends_at: string) => void;
};

function formatDate(date: string | null | undefined) {
  if (!date) return "";
  const d = new Date(date);
  return d.toISOString().slice(0, 16);
}

function getFlashStatus(product: Product) {
  return (
    typeof product.price_flash === "number" &&
    !isNaN(product.price_flash) &&
    product.price_flash > 0 &&
    product.price_flash < product.price
  );
}

export function ProductsOverview({
  products = [],
  onToggleFlash,
  onUpdateFlashEnd,
}: ProductsOverviewProps) {
  const [showOnlyFlash, setShowOnlyFlash] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  // AJOUT RECHERCHE
  const [search, setSearch] = useState('');

  const displayed = (showOnlyFlash
    ? products.filter(getFlashStatus)
    : products
  ).filter(p =>
    search.trim().length === 0
      ? true
      : p.name?.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleToggleFlash = (p: Product) => {
    if (!onToggleFlash) return;
    onToggleFlash(p.id, !getFlashStatus(p));
  };

  const handleFlashEndChange = (p: Product, val: string) => {
    if (!onUpdateFlashEnd) return;
    onUpdateFlashEnd(p.id, val);
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-xl">Produits ({displayed.length})</h2>
        <div className="flex gap-3 items-center">
          {/* Barre de recherche */}
          <input
            type="text"
            placeholder="Rechercher un produit…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="border rounded px-2 py-1 w-48 text-sm"
          />
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={showOnlyFlash}
              onChange={e => setShowOnlyFlash(e.target.checked)}
              className="form-checkbox accent-red-600"
            />
            Vente Flash uniquement
          </label>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-white shadow">
        <table className="min-w-full text-sm">
          <thead className="bg-[#f8f8f8] text-gray-700">
            <tr>
              <th className="py-3 px-2">Produit</th>
              <th className="py-3 px-2">Prix</th>
              <th className="py-3 px-2">Prix Flash</th>
              <th className="py-3 px-2">Fin Flash</th>
              <th className="py-3 px-2">Stock</th>
              <th className="py-3 px-2">Boutique</th>
              <th className="py-3 px-2">Statut Flash</th>
              <th className="py-3 px-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayed.map((p) => {
              const isFlash = getFlashStatus(p);
              return (
                <tr key={p.id} className="border-t">
                  <td className="py-2 px-2 font-medium">{p.name}</td>
                  <td className="py-2 px-2">{formatPrice(p.price)}</td>
                  <td className="py-2 px-2">
                    {p.price_flash && p.price_flash > 0
                      ? formatPrice(p.price_flash)
                      : "-"}
                  </td>
                  <td className="py-2 px-2">
                    <input
                      type="datetime-local"
                      value={formatDate(p.flash_ends_at)}
                      onChange={(e) =>
                        handleFlashEndChange(p, e.target.value)
                      }
                      className="px-1 border rounded text-xs"
                      style={{ maxWidth: 165 }}
                    />
                  </td>
                  <td className="py-2 px-2">{p.stock}</td>
                  <td className="py-2 px-2">{p.shop_id?.slice(0, 6)}…</td>
                  <td className="py-2 px-2">
                    {isFlash ? (
                      <span className="inline-block bg-red-600 text-white px-2 py-0.5 rounded text-xs font-bold">
                        VENTE FLASH
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">—</span>
                    )}
                  </td>
                  <td className="py-2 px-2 space-x-2">
                    <button
                      className={`px-2 py-1 rounded text-xs font-bold ${isFlash
                        ? "bg-gray-100 text-red-700 border border-red-400"
                        : "bg-red-600 text-white"
                        }`}
                      onClick={() => handleToggleFlash(p)}
                    >
                      {isFlash ? "Désactiver" : "Activer Flash"}
                    </button>
                    <button
                      className="px-2 py-1 rounded text-xs font-bold bg-blue-600 text-white"
                      onClick={() => setEditProduct(p)}
                    >
                      Modifier
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {displayed.length === 0 && (
          <div className="py-8 text-center text-gray-500">Aucun produit</div>
        )}
      </div>

      {/* Popin d'édition rapide */}
      {editProduct && (
        <EditProductModal
          product={editProduct}
          onClose={() => setEditProduct(null)}
          // Ajoute ici les callbacks d'update produit
        />
      )}
    </div>
  );
}

// Exemple de popin rapide : à brancher sur ton formulaire custom ou ton API
function EditProductModal({ product, onClose }: { product: Product, onClose: () => void }) {
  // Ici tu mets le vrai formulaire selon tes besoins
  return (
    <Dialog open={true} onClose={onClose}>
      <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-7 w-[90vw] max-w-md">
          <h3 className="font-bold text-lg mb-4">Modifier produit</h3>
          <div className="mb-2"><b>Nom :</b> {product.name}</div>
          <div className="mb-2"><b>Prix :</b> {formatPrice(product.price)}</div>
          <div className="mb-2"><b>Prix flash :</b> {product.price_flash ? formatPrice(product.price_flash) : "—"}</div>
          <div className="mb-2"><b>Fin flash :</b> {product.flash_ends_at ? new Date(product.flash_ends_at).toLocaleString() : "—"}</div>
          {/* ...autres champs custom */}
          <button onClick={onClose} className="mt-4 px-4 py-2 bg-black text-white rounded font-bold text-sm w-full">
            Fermer
          </button>
        </div>
      </div>
    </Dialog>
  );
}
