// components/dashboard/products/ProductCard.tsx
"use client";

import { useRef, useEffect, useState, useMemo } from "react";
import { ImageOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gsap } from "gsap";
import ProductPriceDashboard from "@/components/dashboard/products/ProductPriceDashboard"; // Affichage du prix flash

export interface ProductCardProps {
  product: any;
  idx: number;
  onEdit: (product: any) => void;
  setProducts: React.Dispatch<React.SetStateAction<any[]>>;
  onDelete: (id: string) => Promise<void>;
}

/** Résout la meilleure URL d'image à afficher pour un produit */
function resolveProductCover(p: any): string | null {
  if (!p) return null;

  // 1) Champ dédié
  if (typeof p.image_url === "string" && p.image_url.trim()) return p.image_url.trim();

  // 2) images peut être array (objets/strings) ou string JSON
  let imgs: any[] | null = null;

  if (Array.isArray(p.images)) {
    imgs = p.images;
  } else if (typeof p.images === "string") {
    try {
      const parsed = JSON.parse(p.images);
      if (Array.isArray(parsed)) imgs = parsed;
    } catch {
      // ignore JSON parse error
    }
  }

  if (imgs && imgs.length) {
    // priorité: objet isDefault avec url
    const def = imgs.find((x) => x && typeof x === "object" && x.isDefault && x.url)?.url;
    if (typeof def === "string" && def.trim()) return def.trim();

    // ensuite: premier objet avec url
    const firstObjUrl = imgs.find((x) => x && typeof x === "object" && x.url)?.url;
    if (typeof firstObjUrl === "string" && firstObjUrl.trim()) return firstObjUrl.trim();

    // enfin: première string non vide
    const firstStr = imgs.find((x) => typeof x === "string" && x.trim());
    if (typeof firstStr === "string") return firstStr.trim();
  }

  // 3) anciens alias éventuels
  if (typeof p.image === "string" && p.image.trim()) return p.image.trim();
  if (typeof p.cover === "string" && p.cover.trim()) return p.cover.trim();

  return null;
}

const ProductCard = ({
  product,
  idx,
  onEdit,
  setProducts,
  onDelete,
}: ProductCardProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loadingDelete, setLoadingDelete] = useState(false);

  useEffect(() => {
    if (ref.current) ref.current.style.opacity = "0";
    const t = setTimeout(() => {
      if (ref.current) {
        gsap.fromTo(
          ref.current,
          { opacity: 0, y: 32, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.66, delay: idx * 0.07, ease: "power3.out" }
        );
      }
    }, 100);
    return () => clearTimeout(t);
  }, [product?.id, idx]);

  const handleDelete = async () => {
    setLoadingDelete(true);
    await onDelete(product.id);
    setLoadingDelete(false);
    setShowConfirm(false);
    if (ref.current) {
      gsap.to(ref.current, { opacity: 0, y: 40, scale: 0.94, duration: 0.5, ease: "power1.in" });
    }
  };

  const imageUrl = useMemo(() => resolveProductCover(product), [product]);

  return (
    <div
      ref={ref}
      className="rounded-3xl shadow-lg bg-white/90 border border-[#c2eedb] hover:shadow-2xl hover:ring-2 hover:ring-[#00c292] transition-all duration-300 group flex flex-col h-full backdrop-blur-xl p-6"
      style={{ minHeight: 400, minWidth: 270, margin: "8px" }}
    >
      {/* Confirmation suppression */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="relative bg-white rounded-3xl shadow-2xl border-2 border-[#00c292] w-full max-w-sm p-6 flex flex-col items-center">
            <div className="font-bold text-xl text-[#008060] mb-3">Supprimer ce produit ?</div>
            <div className="text-sm text-gray-500 mb-4">Cette action est irréversible.</div>
            <div className="flex gap-4 mt-2">
              <Button
                onClick={() => setShowConfirm(false)}
                className="bg-white border border-[#00c292] text-[#00c292] rounded-full px-6"
              >
                Annuler
              </Button>
              <Button
                onClick={handleDelete}
                disabled={loadingDelete}
                className="bg-[#d0001f] text-white rounded-full px-6"
              >
                {loadingDelete ? "Suppression..." : "Confirmer"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full aspect-[4/3] bg-zinc-100 rounded-2xl overflow-hidden flex items-center justify-center mb-4">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product?.name || "Product image"}
            className="w-full h-full object-cover"
            draggable={false}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-zinc-400 w-full h-full">
            <ImageOff className="w-10 h-10 mb-1" />
            <span className="text-xs">Aucune image</span>
          </div>
        )}
      </div>

      <div className="flex-1 flex flex-col justify-between">
        <div>
          <div className="font-semibold text-md text-[#008060] truncate">{product?.name}</div>
          <div className="text-xs text-[#00c292] mb-1 truncate">
            Catégorie : {product?.category_name || "Non définie"}
          </div>

          {/* Prix (normal ou flash) */}
          <div className="mb-1 text-sm font-medium flex items-center gap-2">
            <ProductPriceDashboard product={product} />
          </div>
          <div className="mb-1 text-xs text-[#00c292]">
            Stock : <span className="font-semibold">{product?.stock}</span>
          </div>
        </div>

        <div className="flex gap-3 mt-5 w-full">
          <Button
            size="sm"
            variant="outline"
            className="rounded-full px-5 py-2 shadow border-[#c2eedb] text-[#008060] font-bold w-full min-w-[100px]"
            onClick={() => onEdit(product)}
          >
            Modifier
          </Button>
          <Button
            size="sm"
            className="
              rounded-full px-5 py-2 w-full flex items-center gap-2 justify-center
              bg-[#ffe7e7] text-[#d0001f] border-none font-semibold shadow-sm
              hover:bg-[#ffd1d1] hover:scale-105 hover:shadow-lg transition-all
              focus:ring-2 focus:ring-[#ffd1d1] active:scale-95 min-w-[110px]
            "
            onClick={() => setShowConfirm(true)}
          >
            <Trash2 size={16} className="opacity-80" />
            Supprimer
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
