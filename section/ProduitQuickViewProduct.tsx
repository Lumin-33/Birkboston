'use client';

import { useMemo } from "react";
import ProductShowcase, { VariantImage } from "@/components/home/ProductShowcase";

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

  return (
    <div className="p-4">
      <ProductShowcase
        title={product?.name ?? ""}
        description={"voir fiche produit pour description complète"}
        reviewCount={product?.review_count ?? 0}
        stars={product?.stars ?? 0}
        basePrice={product?.price ?? 0}
        oldPrice={product?.old_price ?? undefined}
        promoBadge={product?.promo_badge ?? undefined}
        stockLabel={product?.stock_label ?? undefined}
        mainImageUrl={safeMain}
        variants={variants}
        colors={
          Array.isArray(product?.colors)
            ? product.colors
            : (() => { try { return JSON.parse(product?.colors || "[]"); } catch { return []; } })()
        }
        sizes={
          Array.isArray(product?.sizes)
            ? product.sizes
            : (() => { try { return JSON.parse(product?.sizes || "[]"); } catch { return []; } })()
        }
        bundleOptions={product?.bundles ?? []}
        defaultBundleId={product?.default_bundle ?? undefined}
      />
    </div>
  );
}
