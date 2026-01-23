'use client';

import { useMemo } from "react";
// import ProductShowcase, { VariantImage } from "@/components/home/ProductShowcase";
type VariantImage = any;

export default function ProductQuickViewShowcase({ product }: { product: any }) {
  // Normalisation des images → variants
  const { variants, safeMain } = useMemo(() => {
    const rawImages: any[] = Array.isArray(product?.images)
      ? product.images
      : typeof product?.images === "string"
      ? (() => { try { return JSON.parse(product.images); } catch { return []; } })()
      : [];

    const rawColors: any[] = Array.isArray(product?.colors)
      ? product.colors
      : typeof product?.colors === "string"
      ? (() => { try { return JSON.parse(product.colors); } catch { return []; } })()
      : [];

    let variants: VariantImage[] = [];

    if (rawImages.length && typeof rawImages[0] === "object" && rawImages[0] !== null) {
      variants = rawImages
        .map((it: any, idx: number) => ({
          id: String(it?.id ?? `var-${idx}`),
          label: it?.label ?? rawColors[idx]?.id ?? `Variante ${idx + 1}`,
          url: typeof it?.url === "string" ? it.url : "",
          swatch: typeof it?.swatch === "string"
            ? it.swatch
            : (rawColors[idx]?.swatch as string | undefined) ?? null,
          isDefault: Boolean(it?.isDefault) || idx === 0,
          stock: typeof it?.stock === "number" ? it.stock : null,
          pairIndex: typeof it?.pairIndex === "number" ? it.pairIndex : idx,
        }))
        .filter((v: VariantImage) => !!v.url);
    } else if (rawImages.length && typeof rawImages[0] === "string") {
      variants = rawImages.map((url: string, idx: number) => ({
        id: `var-${idx}`,
        label: rawColors[idx]?.id ?? `Variante ${idx + 1}`,
        url,
        swatch: (rawColors[idx]?.swatch as string | undefined) ?? null,
        isDefault: idx === 0,
        stock: null,
        pairIndex: idx,
      }));
    }

    const safeMain =
      (typeof product?.image_url === "string" && product.image_url) ||
      variants.find((v) => v.isDefault)?.url ||
      variants[0]?.url ||
      "/images/boston-mauve.png";

    return { variants, safeMain };
  }, [product]);

  // Remplacer ProductShowcase par un placeholder pour éviter l'erreur de build
  return (
    <div className="p-4 border border-dashed border-gray-400 text-gray-500 text-center">
      <div>ProductShowcase manquant</div>
      <div>Nom du produit : {product?.name ?? ""}</div>
      <div>Image principale : <img src={safeMain} alt="Produit" style={{maxWidth:200}} /></div>
    </div>
  );
}
