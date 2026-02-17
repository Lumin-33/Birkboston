// components/templates/ShopWithProductPreview.tsx
'use client';

import { useEffect, useState } from 'react';
import ShopTemplateRenderer, { ShopTemplateRendererProps } from './ShopTemplateRenderer';
import type { ProductShowcaseProps, VariantImage } from '@/components/home/ProductShowcase';

function parseArr(v: any): any[] {
  try {
    if (Array.isArray(v)) return v;
    if (typeof v === 'string' && v.trim()) return JSON.parse(v);
    return [];
  } catch {
    return [];
  }
}

export default function ShopWithProductPreview(
  props: Omit<ShopTemplateRendererProps, 'shop'> & {
    shop: ShopTemplateRendererProps['shop'] & { id: string };
  }
) {
  const { shop, ...rest } = props;

  // Résout le template effectif (query > config > shop)
  const rawTpl =
    (rest.templateSlug ||
      rest.themeConfig?.template ||
      (shop as any)?.template ||
      (shop as any)?.theme_config?.template ||
      'minimal') + '';
  const tpl = (rawTpl.toLowerCase() === 'freshmode' ? 'birkboston' : rawTpl.toLowerCase());

  // ✅ TicketsMaster: pas besoin de produit en preview → on rend direct
  if (tpl === 'ticketmaster') {
    return <ShopTemplateRenderer {...rest} templateSlug={tpl} shop={shop} />;
  }

  // ⚠️ Ne passer AUCUN event handler ici (sinon "Event handlers cannot be passed…")
  const [product, setProduct] = useState<Omit<ProductShowcaseProps, 'onAddToCart'> | null>(
    undefined as any
  );

  useEffect(() => {
    let alive = true;

    // Si pas d'id (ou id "preview"), on ne tente pas de fetch pour les autres templates
    if (!shop?.id || shop.id === 'preview') {
      setProduct(null);
      return () => { alive = false; };
    }

    (async () => {
      try {
        const res = await fetch(`/api/products?page=1&limit=1&shopId=${shop.id}`);
        const json = await res.json();
        const data = Array.isArray(json?.data) ? json.data[0] : null;

        if (!alive) return;
        if (!data) {
          setProduct(null);
          return;
        }

        const rawImages = parseArr(data.images);   // [string] ou [{url,...}]
        const rawColors = parseArr(data.colors);   // [{ id, swatch }]
        const sizesJson =
          Array.isArray(data.sizes_json) && data.sizes_json.length
            ? data.sizes_json
            : String(data.sizes || '')
              .split(',')
              .map((s: string) => s.trim())
              .filter(Boolean);

        // Construire les variantes (miniatures)
        let variants: VariantImage[] = [];
        if (rawImages.length && typeof rawImages[0] === 'object' && rawImages[0] !== null) {
          variants = rawImages
            .map((it: any, idx: number) => ({
              id: String(it?.id ?? `var-${idx}`),
              label: it?.label ?? rawColors[idx]?.id ?? `Variante ${idx + 1}`,
              url: typeof it?.url === 'string' ? it.url : '',
              swatch:
                typeof it?.swatch === 'string'
                  ? it.swatch
                  : (rawColors[idx]?.swatch as string | undefined) ?? null,
              isDefault: Boolean(it?.isDefault) || idx === 0,
              stock: typeof it?.stock === 'number' ? it.stock : null,
              pairIndex: typeof it?.pairIndex === 'number' ? it.pairIndex : idx,
            }))
            .filter((v) => !!v.url);
        } else if (rawImages.length && typeof rawImages[0] === 'string') {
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

        // Image principale sûre
        const safeMain =
          (typeof data.image_url === 'string' && data.image_url) ||
          variants.find((v) => v.isDefault)?.url ||
          variants[0]?.url ||
          '';

        setProduct({
          title: data.name,
          reviewCount: Number(data.review_count ?? 0),
          stars: Number(data.stars ?? 0),
          basePrice: Number(data.price) || 0,
          oldPrice: data.old_price != null ? Number(data.old_price) : undefined,
          promoBadge:
            data.promo_badge ||
            (data.price_flash
              ? `-${Math.round(
                ((Number(data.price) - Number(data.price_flash)) / Number(data.price)) * 100
              )}% sur la 2ᵉ paire`
              : undefined),
          stockLabel:
            data.stock_label || (data.stock > 0 ? `Plus que ${data.stock} en stock` : undefined),

          mainImageUrl: safeMain,
          variants,
          colors: rawColors,
          sizes: sizesJson,
          bundleOptions: parseArr(data.bundles),
          defaultBundleId: data.default_bundle ?? undefined,
        });
      } catch {
        if (!alive) return;
        setProduct(null);
      }
    })();

    return () => {
      alive = false;
    };
  }, [shop?.id]);

  if (product === null) {
    return <div className="p-4 text-center text-gray-500">Aucun produit trouvé pour l’aperçu</div>;
  }
  if (!product) {
    return <div className="p-4 text-center h-screen w-full flex justify-center items-center">
      <div className="flex space-x-2">
        <div className="w-4 h-4 bg-black rounded-full animate-bounce"></div>
        <div className="w-4 h-4 bg-black rounded-full animate-bounce [animation-delay:-0.3s]"></div>
        <div className="w-4 h-4 bg-black rounded-full animate-bounce [animation-delay:-0.6s]"></div>
      </div>
    </div>;
  }

  // On laisse l’objet shop tel quel et on passe le produit via featuredProduct
  return <ShopTemplateRenderer {...rest} shop={shop} featuredProduct={product} />;
}
