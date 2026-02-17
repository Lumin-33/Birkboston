//components/dashboard/products/ProductUploaderPremium.tsx
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { UploadCloud, Trash2, CheckCircle2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gsap } from "gsap";
import { SUB_CATEGORIES } from "@/lib/constants";
import { motion, cubicBezier } from "framer-motion"; // <-- ajouter cubicBezier

const emptyPreview = {
  name: "Nom du produit",
  brand: "Marque",
  price: "Prix",
  stock: "-",
  category: "-",
  image: null as string | null,
  sub_category: "-",
};

const FM_EASE = [0.33, 1, 0.68, 1];

function parseJsonArray<T = any>(v: any, fallback: T[] = []): T[] {
  try {
    if (Array.isArray(v)) return v;
    if (typeof v === "string" && v.trim()) return JSON.parse(v);
    return fallback;
  } catch {
    return fallback;
  }
}
const slugify = (s: string) =>
  (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const normalizeGender = (v: any): "male" | "female" | "unisex" | null => {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return null;
  if (["male", "homme", "man", "m", "men"].includes(s)) return "male";
  if (["female", "femme", "woman", "w", "women", "f"].includes(s)) return "female";
  if (["unisex", "unisexe", "mixte", "u"].includes(s)) return "unisex";
  return null;
};

type ColorRow = { id: string; swatch: string };

/** ---------- Types Bundle pour la DB ----------
 * On garde tes champs FOMO existants (gifts & giftsValue)
 * et on AJOUTE giftItems (vrais produits).
 */
type BundleRow = {
  id: string;
  label: string;
  price: number;
  oldPrice?: number;
  badgeLabel?: string;
  discountLabel?: string;

  // FOMO
  limitedOffer?: boolean;
  endsAt?: string | null;
  gifts?: string[];         // texte libre (rétro-compat)
  giftsValue?: number;      // valeur affichée

  // Nouveaux : vrais cadeaux liés à la table products
  giftItems?: { productId: string; qty?: number }[];
};

type VariantRow = {
  id: string;
  label: string;
  swatch?: string;
  isDefault?: boolean;
  stock?: number;
  pairIndex?: number;
  // UI only:
  file?: File | null;
  url?: string; // url existante (édition)
};

/* =========================================
   GiftPicker (sélecteur de cadeaux produits)
   ========================================= */
type GiftHit = {
  id: string;
  name: string;
  image_url: string | null;
  price: number;
  stock: number | null;
  review_count: number;
  stars: number;
  brand: string | null;
};

function useDebouncedValue<T>(val: T, delay = 350) {
  const [dv, setDv] = useState(val);
  useEffect(() => {
    const t = setTimeout(() => setDv(val), delay);
    return () => clearTimeout(t);
  }, [val, delay]);
  return dv;
}

function GiftPicker({
  shopId,
  mainPrice,
  items,
  onChange,
}: {
  shopId: string;
  mainPrice: number;
  items: { productId: string; qty?: number }[] | undefined;
  onChange: (next: { productId: string; qty?: number }[]) => void;
}) {
  const [q, setQ] = useState("");
  const dq = useDebouncedValue(q, 300);
  const [results, setResults] = useState<GiftHit[]>([]);
  const [loading, setLoading] = useState(false);

  // 🔒 cache persistant des produits vus (pour afficher l’image même si le hit n’est plus dans results)
  const [cache, setCache] = useState<Record<string, GiftHit>>({});

  // petite util d’update cache
  const upsertCache = (arr: GiftHit[]) => {
    if (!arr?.length) return;
    setCache((prev) => {
      const next = { ...prev };
      for (const h of arr) next[h.id] = h;
      return next;
    });
  };

  useEffect(() => {
    let aborted = false;
    const load = async () => {
      setLoading(true);
      try {
        // APRÈS (par ex. 50% + ceil)
        const MAX_GIFT_RATIO = 0.50; // 50% → 34,99 € * 0,50 = 17,50 €, ta ceinture (14,99) passe
        const maxPrice = Math.max(1, Math.ceil((mainPrice || 0) * MAX_GIFT_RATIO));
        const url =
          `/api/search-products?shopId=${encodeURIComponent(shopId || "")}` +
          (maxPrice ? `&maxPrice=${maxPrice}` : "") +
          `&q=${encodeURIComponent(dq)}&limit=12`;
        const res = await fetch(url);
        const json = await res.json();
        const items = Array.isArray(json.items) ? json.items : [];
        if (!aborted) {
          setResults(items);
          upsertCache(items); // 🧠 on mémorise
        }
      } catch {
        if (!aborted) setResults([]);
      } finally {
        if (!aborted) setLoading(false);
      }
    };
    load();
    return () => {
      aborted = true;
    };
  }, [dq, shopId, mainPrice]);

  const selected = Array.isArray(items) ? items : [];
  const selectedIds = new Set(selected.map((x) => x.productId));
  const AT_LIMIT = selected.length >= 3;

  // ✅ ajoute sans écraser, dédupe, clamp à 3, et garde en cache
  const addGift = (hit: GiftHit) => {
    if (selectedIds.has(hit.id) || AT_LIMIT) return;
    upsertCache([hit]);
    const next = [...selected, { productId: hit.id, qty: 1 }].slice(0, 3);
    onChange(next);
  };

  const setQty = (id: string, qty: number) => {
    const n = Math.max(1, qty | 0);
    onChange(selected.map((x) => (x.productId === id ? { ...x, qty: n } : x)));
  };

  const removeGift = (id: string) => {
    onChange(selected.filter((x) => x.productId !== id));
  };

  return (
    <div className="mt-3 rounded-lg border border-gray-200 p-3 bg-white">
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <Label className="text-xs">Ajouter un cadeau (recherche)</Label>
          <Input
            placeholder="Tape le nom… (filtré ≲ 35% du prix)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {loading && <span className="text-xs text-gray-500 pb-2">Recherche…</span>}
      </div>

      <div className="mt-2 grid grid-cols-2 md:grid-cols-3 gap-2">
        {results.map((hit) => {
          const already = selectedIds.has(hit.id);
          return (
            <button
              key={hit.id}
              type="button"
              onClick={() => addGift(hit)}
              className={`flex items-center gap-2 p-2 border rounded text-left ${
                already ? "opacity-60 cursor-not-allowed" : "hover:bg-gray-50"
              }`}
              disabled={already || AT_LIMIT}
              title={
                already
                  ? "Déjà ajouté"
                  : AT_LIMIT
                  ? "Limite : 3 cadeaux"
                  : "Ajouter ce cadeau"
              }
            >
              <img
                src={hit.image_url || "/placeholder.png"}
                alt=""
                className="w-10 h-10 rounded object-cover"
              />
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{hit.name}</div>
                <div className="text-[11px] text-gray-500 truncate">
                  {hit.brand ? `${hit.brand} · ` : ""}
                  {hit.price.toFixed(2)} €
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {selected.length > 0 && (
        <>
          <div className="mt-3 text-xs font-semibold">
            Cadeaux sélectionnés ({selected.length}/3)
          </div>
          <div className="mt-2 space-y-2">
            {selected.map((it) => {
              // 🔎 on récupère depuis le cache si pas dans results
              const hit = cache[it.productId];
              return (
                <div
                  key={it.productId}
                  className="flex items-center gap-2 p-2 border rounded"
                >
                  <img
                    src={hit?.image_url || "/placeholder.png"}
                    alt=""
                    className="w-10 h-10 rounded object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">
                      {hit?.name || it.productId}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {hit ? `${hit.price.toFixed(2)} €` : "…"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Label className="text-[11px]">Qté</Label>
                    <Input
                      type="number"
                      className="w-16 h-7"
                      value={it.qty ?? 1}
                      min={1}
                      onChange={(e) =>
                        setQty(it.productId, Math.max(1, parseInt(e.target.value || "1", 10)))
                      }
                    />
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => removeGift(it.productId)}
                    className="h-7"
                  >
                    Retirer
                  </Button>
                </div>
              );
            })}
          </div>
        </>
      )}

      <p className="text-[11px] text-gray-500 mt-2">
        Astuce : vise des articles &lt;≈35% du prix, bien notés / avec avis. Limite : 3 cadeaux.
      </p>
    </div>
  );
}


/* ========================================= */

export default function ProductUploaderPremium({
  onSuccess,
  onClose,
  initialData,
}: {
  onSuccess?: () => void;
  onClose?: () => void;
  initialData?: any;
}) {
  // Champs principaux
  const [name, setName] = useState<string>(initialData?.name || "");
  const [brand, setBrand] = useState<string>(initialData?.brand || "");
  const [price, setPrice] = useState<string>(initialData?.price?.toString() || "");
  const [stock, setStock] = useState<string>(initialData?.stock?.toString() || "");
  const [shopId, setShopId] = useState<string>(initialData?.shop_id || "");
  const [categoryId, setCategoryId] = useState<string>(initialData?.category_id || "");
  const [isGift, setIsGift] = useState<boolean>(!!initialData?.is_gift);


  // Images générales (legacy / galerie)
  const [images, setImages] = useState<File[]>([]);
  const [oldImageUrls, setOldImageUrls] = useState<string[]>(
    initialData?.images
      ? Array.isArray(initialData.images)
        ? initialData.images
            .map((x: any) => (typeof x === "string" ? x : x?.url))
            .filter(Boolean)
        : typeof initialData.images === "string"
        ? parseJsonArray<string>(initialData.images, [])
        : []
      : []
  );
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isActive, setIsActive] = useState(
    typeof initialData?.is_active === "boolean" ? initialData.is_active : true
  );

  // Champs avancés (legacy + description)
  const [description, setDescription] = useState<string>(initialData?.description || "");
  const [oldPrice, setOldPrice] = useState<string>(initialData?.old_price?.toString() || "");
  const [color, setColor] = useState<string>(initialData?.color || ""); // legacy text
  const [sizesLegacy, setSizesLegacy] = useState<string>(initialData?.sizes || ""); // legacy CSV
  const [sourceUrl, setSourceUrl] = useState<string>(initialData?.source_url || "");
  const [supplierPrice, setSupplierPrice] = useState<string>(
    initialData?.supplier_price?.toString() || ""
  );
  const [supplierName, setSupplierName] = useState<string>(initialData?.supplier_name || "");
  const [gender, setGender] = useState<string>(normalizeGender(initialData?.gender) || "");
  const [subCategory, setSubCategory] = useState<string>(initialData?.sub_category || "");

  // Nouveaux champs plug-and-play (legacy)
  const [colorsJson, setColorsJson] = useState<ColorRow[]>(
    parseJsonArray<ColorRow>(initialData?.colors, [])
  );
  const [sizesJson, setSizesJson] = useState<(string | number)[]>(
    parseJsonArray<string | number>(initialData?.sizes_json, [])
  );
  const [sizeInput, setSizeInput] = useState<string>("");

  // Bundles
  const [bundles, setBundles] = useState<BundleRow[]>(
    parseJsonArray<BundleRow>(initialData?.bundles, [])
  );
  const [defaultBundle, setDefaultBundle] = useState<string>(
    initialData?.default_bundle || ""
  );

  // Variantes (NOUVEAU)
  const [variants, setVariants] = useState<VariantRow[]>(() => {
    if (Array.isArray(initialData?.images)) {
      const arr = initialData.images.map((v: any, i: number) =>
        typeof v === "string"
          ? { id: `var-${i}`, label: `Variante ${i + 1}`, url: v }
          : {
              id: v.id || `var-${i}`,
              label: v.label || `Variante ${i + 1}`,
              swatch: v.swatch,
              isDefault: !!v.isDefault || i === 0,
              stock: v.stock,
              pairIndex: v.pairIndex,
              url: v.url || v.image_url || null,
            }
      );
      if (arr.length) return arr;
    }
    const colors = parseJsonArray<ColorRow>(initialData?.colors, []);
    const imgs =
      Array.isArray(initialData?.images) && initialData.images.length
        ? initialData.images
            .map((x: any) => (typeof x === "string" ? x : x?.url))
            .filter(Boolean)
        : [];
    if (colors.length || imgs.length) {
      const max = Math.max(colors.length, imgs.length);
      const out: VariantRow[] = [];
      for (let i = 0; i < max; i++) {
        out.push({
          id: colors[i]?.id || `var-${i}`,
          label: colors[i]?.id || `Variante ${i + 1}`,
          swatch: colors[i]?.swatch,
          url: imgs[i] || imgs[0] || undefined,
          isDefault: i === 0,
        });
      }
      return out;
    }
    return [];
  });

  // Champs vitrine
  const [reviewCount, setReviewCount] = useState<number>(initialData?.review_count ?? 0);
  const [stars, setStars] = useState<number>(initialData?.stars ?? 0);
  const [promoBadge, setPromoBadge] = useState<string>(initialData?.promo_badge || "");
  const [stockLabel, setStockLabel] = useState<string>(initialData?.stock_label || "");

  // States API
  const [shops, setShops] = useState<{ id: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ⤵️ “Unisexe” virtuelle
  const categoriesUi = useMemo(() => {
    const hasUnisex = categories.some(
      (c) => c?.name?.trim().toLowerCase() === "unisexe"
    );
    return hasUnisex
      ? categories
      : [...categories, { id: "__UNISEX__", name: "Unisexe" }];
  }, [categories]);

  // Scroll refs
  const advancedRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Aperçu live
  const preview = {
    name: name || emptyPreview.name,
    brand: brand || emptyPreview.brand,
    price: price ? `${price} €` : emptyPreview.price,
    stock: stock || emptyPreview.stock,
    category:
      categoriesUi.find((c) => c.id === categoryId)?.name || emptyPreview.category,
    image:
      variants.find((v) => v.isDefault)?.url ||
      previewUrls[0] ||
      oldImageUrls[0] ||
      null,
    sub_category: subCategory || emptyPreview.sub_category,
  };

  // bootstrap selects
  useEffect(() => {
    fetch("/api/shops")
      .then((r) => r.json())
      .then((data) =>
        setShops(
          Array.isArray(data)
            ? data.map((shop: any) => ({ id: shop.id, name: shop.name }))
            : []
        )
      );
    fetch("/api/categories/root")
      .then((r) => r.json())
      .then((data) =>
        setCategories(
          Array.isArray(data)
            ? data.map((c: any) => ({ id: c.id, name: c.name }))
            : []
        )
      );
  }, []);

  // micro animations
  useEffect(() => {
    if (
      name ||
      brand ||
      price ||
      stock ||
      previewUrls.length ||
      oldImageUrls.length ||
      variants.length
    ) {
      gsap.fromTo(
        ".product-preview-card",
        { scale: 0.98, boxShadow: "0 0 0 0 #00c292" },
        {
          scale: 1,
          boxShadow: "0 0 0 14px #00c29222",
          duration: 0.33,
          clearProps: "boxShadow",
        }
      );
    }
  }, [name, brand, price, stock, previewUrls, oldImageUrls, variants]);

  useEffect(() => {
    if (success) {
      gsap.fromTo(
        ".product-preview-card",
        { scale: 1.04 },
        { scale: 1, duration: 0.4, yoyo: true, repeat: 1 }
      );
    }
  }, [success]);

  useEffect(() => {
    if (showAdvanced && advancedRef.current) {
      advancedRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [showAdvanced]);

  // clavier
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose?.();
      if (
        e.key === "Enter" &&
        e.target instanceof HTMLElement &&
        e.target.tagName !== "TEXTAREA"
      ) {
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // défaut bundle si vide
  useEffect(() => {
    if (!defaultBundle && bundles.length > 0) {
      setDefaultBundle(
        bundles[0].id || slugify(bundles[0].label || `bundle-${Date.now()}`)
      );
    }
  }, [bundles, defaultBundle]);

  // images (legacy) handlers
  const updateImageList = (newImages: File[]) => {
    const allImages = [...images, ...newImages].slice(0, 10);
    setImages(allImages);
    setPreviewUrls(allImages.map((file) => URL.createObjectURL(file)));
  };
  const removeOldImage = (idx: number) => {
    const updated = [...oldImageUrls];
    updated.splice(idx, 1);
    setOldImageUrls(updated);
  };
  const removeNewImage = (idx: number) => {
    const updated = [...images];
    updated.splice(idx, 1);
    setImages(updated);
    setPreviewUrls(updated.map((f) => URL.createObjectURL(f)));
  };

  // colors handlers (legacy)
  const addColor = () =>
    setColorsJson((arr) => [...arr, { id: "", swatch: "#000000" }]);
  const updateColor = (i: number, field: keyof ColorRow, value: string) =>
    setColorsJson((arr) =>
      arr.map((c, idx) => (idx === i ? { ...c, [field]: value } : c))
    );
  const removeColor = (i: number) =>
    setColorsJson((arr) => arr.filter((_, idx) => idx !== i));

  // sizes_json handlers
  const addSize = () => {
    const v = sizeInput.trim();
    if (!v) return;
    setSizesJson((arr) => [...arr, v]);
    setSizeInput("");
  };
  const removeSize = (i: number) =>
    setSizesJson((arr) => arr.filter((_, idx) => idx !== i));

  // bundles handlers
  const addBundle = () =>
    setBundles((arr) => [
      ...arr,
      {
        id: `bundle-${arr.length + 1}`,
        label: "",
        price: 0,
        oldPrice: undefined,
        badgeLabel: "",
        discountLabel: "",
        limitedOffer: false,
        endsAt: null,
        gifts: [],
        giftsValue: undefined,
        giftItems: [],
      },
    ]);
  const updateBundle = <K extends keyof BundleRow>(
    i: number,
    key: K,
    value: BundleRow[K]
  ) =>
    setBundles((arr) =>
      arr.map((b, idx) => (idx === i ? { ...b, [key]: value } : b))
    );
  const removeBundle = (i: number) => {
    const removedId = bundles[i]?.id;
    setBundles((arr) => arr.filter((_, idx) => idx !== i));
    if (removedId && removedId === defaultBundle) setDefaultBundle("");
  };

  // Variants handlers
  const addVariant = () =>
    setVariants((arr) => [
      ...arr,
      {
        id: `var-${Date.now()}`,
        label: "",
        swatch: "#cccccc",
        isDefault: arr.length === 0,
        file: null,
      },
    ]);
  const removeVariant = (i: number) =>
    setVariants((arr) => arr.filter((_, idx) => idx !== i));
  const setDefaultVariant = (i: number) =>
    setVariants((arr) => arr.map((v, idx) => ({ ...v, isDefault: idx === i })));

  // SUBMIT avec variantes
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const form = new FormData();
      form.append("name", name);
      form.append("brand", brand);
      form.append("slug", slugify(name));
      form.append("price", price);
      form.append("old_price", oldPrice);
      form.append("stock", stock);
      form.append("color", color);
      form.append("shop_id", shopId);
      form.append("is_gift", isGift ? "true" : "false");


      const categoryIdToSend = categoryId === "__UNISEX__" ? "" : categoryId;
      form.append("category_id", categoryIdToSend);

      form.append("description", description);

      const sizesCsv =
        (sizesLegacy || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean).length > 0
          ? sizesLegacy
          : sizesJson.map(String).join(",");
      form.append("sizes", sizesCsv);

      // vitrines
      form.append("review_count", String(reviewCount));
      form.append("stars", String(stars));
      if (promoBadge) form.append("promo_badge", promoBadge);
      if (stockLabel) form.append("stock_label", stockLabel);

      form.append("source_url", sourceUrl);
      form.append("supplier_price", supplierPrice);
      form.append("supplier_name", supplierName);
      form.append("sub_category", subCategory);

      const normalizedGender =
        normalizeGender(gender) ?? (categoryId === "__UNISEX__" ? "unisex" : null);
      form.append("gender", normalizedGender ?? "");
      form.append("is_active", isActive ? "true" : "false");

      // ---- variantes / bundles JSON ----
      const useVariants = variants.length > 0;
      if (useVariants) {
        form.append("sizes_json", JSON.stringify(sizesJson));
        form.append("bundles", JSON.stringify(bundles));
        if (defaultBundle) form.append("default_bundle", defaultBundle);

        const variantsJson = variants.map(({ file, ...rest }) => rest);
        form.append("variants_json", JSON.stringify(variantsJson));
        form.append("use_variants", "true");

        variants.forEach((v, i) => {
          if (v.file) form.append(`variant_image_${i}`, v.file);
        });

        if (oldImageUrls.length > 0) {
          form.append("old_images", JSON.stringify(oldImageUrls));
        }
        images.forEach((file) => form.append("images", file));
      } else {
        form.append("colors", JSON.stringify(colorsJson));
        form.append("sizes_json", JSON.stringify(sizesJson));
        form.append("bundles", JSON.stringify(bundles));
        if (defaultBundle) form.append("default_bundle", defaultBundle);

        if (oldImageUrls.length > 0) {
          form.append("old_images", JSON.stringify(oldImageUrls));
        }
        images.forEach((file) => form.append("images", file));
      }

      let url = "/api/dashboard/upload-product";
      let method: "POST" | "PATCH" = "POST";
      if (initialData?.id) {
        url = `/api/products/${initialData.id}`;
        method = "PATCH";
      }

      const res = await fetch(url, { method, body: form });
      const json = await res.json();

      setLoading(false);
      if (json.success) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 1400);
        onSuccess?.();

        if (!initialData?.id) {
          // reset
          setName("");
          setBrand("");
          setPrice("");
          setStock("");
          setCategoryId("");
          setDescription("");
          setOldPrice("");
          setColor("");
          setSizesLegacy("");
          setSourceUrl("");
          setSupplierPrice("");
          setSupplierName("");
          setSubCategory("");
          setGender("");
          setImages([]);
          setPreviewUrls([]);
          setShopId("");
          setOldImageUrls([]);
          setIsActive(true);

          setColorsJson([]);
          setSizesJson([]);
          setBundles([]);
          setDefaultBundle("");
          setReviewCount(0);
          setStars(0);
          setPromoBadge("");
          setStockLabel("");

          setVariants([]);
          setIsGift(false);
        }
      } else {
        setError(json.error || "Erreur inattendue");
      }
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || "Erreur inattendue");
    }
  };

  return (
    <div className="w-full flex flex-col xl:flex-row gap-0">
      {/* Formulaire gauche scrollable */}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className="flex-1 min-w-[330px] bg-white p-8 rounded-l-2xl max-h-[75vh] overflow-y-auto custom-scroll"
        autoComplete="off"
      >
        <div className="font-bold text-[#00c292] text-2xl mb-2">
          {initialData?.id ? "Modifier le produit" : "Ajouter un produit"}
        </div>

        {/* === Switch is_active === */}
        <div className="mb-3 flex items-center gap-2">
          <input
            id="active-switch"
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-[#00c292] w-5 h-5 rounded transition"
          />
          <Label
            htmlFor="active-switch"
            className="font-semibold text-[#008060] cursor-pointer select-none"
          >
            Afficher ce produit côté boutique
          </Label>
        </div>

        {/* Lignes principales */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <Label>Nom *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <Label>Marque *</Label>
            <Input value={brand} onChange={(e) => setBrand(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <Label>Prix (€) *</Label>
            <Input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Stock *</Label>
            <Input
              type="number"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="mb-4">
          <Label>Boutique *</Label>
          <select
            className="w-full rounded-full border-[#c2eedb]"
            value={shopId}
            onChange={(e) => setShopId(e.target.value)}
            required
          >
            <option value="">Sélectionnez une boutique...</option>
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <Label>Catégorie *</Label>
          <select
            className="w-full rounded-full border-[#c2eedb]"
            value={categoryId}
            onChange={(e) => {
              const v = e.target.value;
              setCategoryId(v);
              if (v === "__UNISEX__" && gender !== "unisex") setGender("unisex");
            }}
            required
          >
            <option value="">Sélectionnez une catégorie...</option>
            {categoriesUi.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">
            L’option <strong>Unisexe</strong> établit le genre à <em>Unisexe</em>.
          </p>
        </div>

        {/* Images générales */}
        <div className="mb-6">
          <Label>Images générales (facultatif)</Label>
          <Input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => updateImageList(Array.from(e.target.files || []))}
          />
          {oldImageUrls.length > 0 && (
            <div className="flex gap-2 mt-2 flex-wrap">
              {oldImageUrls.map((url, i) => (
                <div key={i} className="relative">
                  <img
                    src={url}
                    className="w-16 h-16 object-cover rounded shadow"
                    alt="old"
                  />
                  <button
                    type="button"
                    onClick={() => removeOldImage(i)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-[#d0001f] text-white"
                    title="Supprimer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          {previewUrls.length > 0 && (
            <div className="flex gap-2 mt-2 flex-wrap">
              {previewUrls.map((url, i) => (
                <div key={i} className="relative">
                  <img
                    src={url}
                    className="w-16 h-16 object-cover rounded shadow"
                    alt="preview"
                  />
                  <button
                    type="button"
                    onClick={() => removeNewImage(i)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-[#d0001f] text-white"
                    title="Retirer"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-gray-500 mt-1">
            Ces images peuvent servir de galerie générale. Les variantes ci-dessous
            pilotent la photo et le swatch par défaut.
          </p>
        </div>

        {/* —— Options vitrines —— */}
        <div className="mb-6 grid grid-cols-2 gap-4">
          <div>
            <Label>Nombre d’avis</Label>
            <Input
              type="number"
              value={reviewCount}
              onChange={(e) =>
                setReviewCount(parseInt(e.target.value || "0", 10))
              }
            />
          </div>
          <div>
            <Label>Étoiles (0–5)</Label>
            <Input
              type="number"
              min={0}
              max={5}
              value={stars}
              onChange={(e) => {
                const n = Math.max(
                  0,
                  Math.min(5, parseInt(e.target.value || "0", 10))
                );
                setStars(n);
              }}
            />
          </div>
          <div className="col-span-2">
            <Label>Badge promo (ex: -25% sur la 2ᵉ paire)</Label>
            <Input
              value={promoBadge}
              onChange={(e) => setPromoBadge(e.target.value)}
            />
          </div>
          <div className="col-span-2">
            <Label>Label stock (ex: Plus que 3 en stock)</Label>
            <Input
              value={stockLabel}
              onChange={(e) => setStockLabel(e.target.value)}
            />
          </div>
        </div>
          {/* === Switch is_gift === */}
        <div className="mb-3 flex items-center gap-2">
          <input
            id="gift-switch"
            type="checkbox"
            checked={isGift}
            onChange={(e) => setIsGift(e.target.checked)}
            className="accent-[#00c292] w-5 h-5 rounded transition"
          />
          <Label
            htmlFor="gift-switch"
            className="text-sm text-gray-700 cursor-pointer select-none"
          >
            Marquer comme <strong>cadeau</strong> (masqué du catalogue)
          </Label>
        </div>

        {/* —— Variantes —— */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <Label>Variantes (paires)</Label>
            <Button
              type="button"
              onClick={addVariant}
              className="h-8 px-3 bg-[#00c292] hover:bg-[#008060] text-white rounded-full"
            >
              <Plus className="w-4 h-4 mr-1" /> Ajouter
            </Button>
          </div>
          <div className="mt-3 space-y-3">
            {variants.length === 0 && (
              <div className="text-sm text-gray-500">
                Aucune variante. Ajoutez au moins une entrée.
              </div>
            )}
            {variants.map((v, i) => (
              <div
                key={v.id}
                className="border rounded-xl p-3 grid grid-cols-12 gap-2 items-start"
              >
                <div className="col-span-12 md:col-span-4">
                  <Label className="text-xs">Libellé</Label>
                  <Input
                    placeholder="ex: Mauve / Marron"
                    value={v.label}
                    onChange={(e) =>
                      setVariants((arr) =>
                        arr.map((x, ix) =>
                          ix === i ? { ...x, label: e.target.value } : x
                        )
                      )
                    }
                  />
                </div>
                <div className="col-span-12 md:col-span-3">
                  <Label className="text-xs">Swatch</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      className="w-10 h-10 rounded border"
                      value={v.swatch || "#cccccc"}
                      onChange={(e) =>
                        setVariants((arr) =>
                          arr.map((x, ix) =>
                            ix === i ? { ...x, swatch: e.target.value } : x
                          )
                        )
                      }
                      title="Couleur"
                    />
                    <Input
                      placeholder="#A2854B"
                      value={v.swatch || ""}
                      onChange={(e) =>
                        setVariants((arr) =>
                          arr.map((x, ix) =>
                            ix === i ? { ...x, swatch: e.target.value } : x
                          )
                        )
                      }
                    />
                  </div>
                </div>

                <div className="col-span-12 md:col-span-3">
                  <Label className="text-xs">Image</Label>
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setVariants((arr) =>
                        arr.map((x, ix) =>
                          ix === i
                            ? { ...x, file: e.target.files?.[0] || null }
                            : x
                        )
                      )
                    }
                  />
                  {v.url && !v.file && (
                    <img
                      src={v.url}
                      className="mt-2 w-12 h-12 rounded object-cover"
                      alt=""
                    />
                  )}
                </div>

                <div className="col-span-12 md:col-span-2">
                  <Label className="text-xs">Stock (opt.)</Label>
                  <Input
                    type="number"
                    value={v.stock ?? ""}
                    onChange={(e) =>
                      setVariants((arr) =>
                        arr.map((x, ix) =>
                          ix === i
                            ? {
                                ...x,
                                stock:
                                  e.target.value === ""
                                    ? undefined
                                    : Number(e.target.value),
                              }
                            : x
                        )
                      )
                    }
                  />
                </div>

                <div className="col-span-12 md:col-span-3 flex items-center gap-2 mt-1">
                  <input
                    type="radio"
                    name="default_variant"
                    checked={!!v.isDefault}
                    onChange={() => setDefaultVariant(i)}
                    className="accent-[#00c292]"
                  />
                  <span className="text-sm text-gray-700">Variante par défaut</span>
                </div>

                <div className="col-span-12 md:col-span-12 flex justify-end">
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => removeVariant(i)}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Retirer
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Si des variantes sont présentes, elles pilotent la colonne{" "}
            <code>products.images</code> (jsonb).
          </p>
        </div>

        {/* —— Tailles / Pointures (JSON) —— */}
        <div className="mb-6">
          <Label>Tailles / Pointures (JSON)</Label>
          <div className="flex gap-2 mt-2">
            <Input
              placeholder="ex: 36, 38, 40 ou M, L"
              value={sizeInput}
              onChange={(e) => setSizeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSize();
                }
              }}
            />
            <Button
              type="button"
              onClick={addSize}
              className="bg-[#00c292] hover:bg-[#008060] text-white"
            >
              <Plus className="w-4 h-4 mr-1" /> Ajouter
            </Button>
          </div>
          {sizesJson.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {sizesJson.map((sz, i) => (
                <span
                  key={`${sz}-${i}`}
                  className="px-3 py-1 text-sm rounded-full bg-[#e6f7f0] text-[#008060] border border-[#c2eedb] flex items-center gap-2"
                >
                  {String(sz)}
                  <button
                    type="button"
                    onClick={() => removeSize(i)}
                    className="text-[#d0001f]"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          <p className="text-xs text-gray-500 mt-1">
            Le champ CSV historique « Tailles / dimensions » est toujours envoyé
            pour compatibilité.
          </p>
        </div>

        {/* —— Bundles / Offres packagées —— */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <Label>Offres packagées (Bundles)</Label>
            <Button
              type="button"
              onClick={addBundle}
              className="h-8 px-3 bg-[#00c292] hover:bg-[#008060] text-white rounded-full"
            >
              <Plus className="w-4 h-4 mr-1" /> Ajouter une offre
            </Button>
          </div>
          <div className="mt-3 space-y-3">
            {bundles.length === 0 && (
              <div className="text-sm text-gray-500">
                Aucune offre. Ajoutez un bundle pour la section "Offres packagées".
              </div>
            )}
            {bundles.map((b, i) => (
              <div
                key={i}
                className="border rounded-xl p-3 grid grid-cols-12 gap-2 items-start"
              >
                <div className="col-span-12 md:col-span-6">
                  <Label className="text-xs">ID</Label>
                  <Input
                    placeholder="ex: pack-2-paires"
                    value={b.id}
                    onChange={(e) =>
                      setBundles((arr) =>
                        arr.map((x, ix) =>
                          ix === i ? { ...x, id: slugify(e.target.value) } : x
                        )
                      )
                    }
                  />
                </div>
                <div className="col-span-12 md:col-span-6">
                  <Label className="text-xs">Label</Label>
                  <Input
                    placeholder="ex: 2 paires de Boston"
                    value={b.label}
                    onChange={(e) =>
                      setBundles((arr) =>
                        arr.map((x, ix) =>
                          ix === i ? { ...x, label: e.target.value } : x
                        )
                      )
                    }
                  />
                </div>
                <div className="col-span-6 md:col-span-3">
                  <Label className="text-xs">Prix (€)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={String(b.price ?? "")}
                    onChange={(e) =>
                      setBundles((arr) =>
                        arr.map((x, ix) =>
                          ix === i
                            ? {
                                ...x,
                                price: parseFloat(e.target.value || "0"),
                              }
                            : x
                        )
                      )
                    }
                  />
                </div>
                <div className="col-span-6 md:col-span-3">
                  <Label className="text-xs">Prix barré (€)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={b.oldPrice != null ? String(b.oldPrice) : ""}
                    onChange={(e) =>
                      setBundles((arr) =>
                        arr.map((x, ix) =>
                          ix === i
                            ? {
                                ...x,
                                oldPrice:
                                  e.target.value === ""
                                    ? undefined
                                    : parseFloat(e.target.value),
                              }
                            : x
                        )
                      )
                    }
                  />
                </div>
                <div className="col-span-12 md:col-span-3">
                  <Label className="text-xs">Badge</Label>
                  <Input
                    placeholder="ex: Meilleure offre"
                    value={b.badgeLabel || ""}
                    onChange={(e) =>
                      setBundles((arr) =>
                        arr.map((x, ix) =>
                          ix === i ? { ...x, badgeLabel: e.target.value } : x
                        )
                      )
                    }
                  />
                </div>
                <div className="col-span-12 md:col-span-3">
                  <Label className="text-xs">Réduction</Label>
                  <Input
                    placeholder="ex: –25% sur la 2ᵉ paire"
                    value={b.discountLabel || ""}
                    onChange={(e) =>
                      setBundles((arr) =>
                        arr.map((x, ix) =>
                          ix === i
                            ? { ...x, discountLabel: e.target.value }
                            : x
                        )
                      )
                    }
                  />
                </div>

                {/* —— Mini-groupe FOMO —— */}
                <div className="col-span-12 grid grid-cols-12 gap-2">
                  <div className="col-span-6 md:col-span-3">
                    <Label className="text-xs">Limited offer</Label>
                    <div className="mt-2">
                      <input
                        type="checkbox"
                        checked={!!b.limitedOffer}
                        onChange={(e) =>
                          updateBundle(i, "limitedOffer", e.target.checked)
                        }
                        className="accent-[#00c292]"
                      />
                      <span className="ml-2 text-sm">Afficher le badge</span>
                    </div>
                  </div>

                  <div className="col-span-6 md:col-span-4">
                    <Label className="text-xs">Fin de l’offre (ISO)</Label>
                    <Input
                      type="datetime-local"
                      value={b.endsAt ?? ""}
                      onChange={(e) =>
                        updateBundle(i, "endsAt", e.target.value || null)
                      }
                    />
                  </div>

                  <div className="col-span-6 md:col-span-3">
                    <Label className="text-xs">Valeur cadeaux (€)</Label>
                    <Input
                      type="number"
                      step="1"
                      value={b.giftsValue ?? ""}
                      onChange={(e) =>
                        updateBundle(
                          i,
                          "giftsValue",
                          e.target.value === ""
                            ? undefined
                            : Number(e.target.value)
                        )
                      }
                    />
                  </div>

                  <div className="col-span-12 md:col-span-12">
                    <Label className="text-xs">Cadeaux (texte, séparés par “|”)</Label>
                    <Input
                      placeholder="Dumbbells 5lbs | Yoga Mat | Jump Rope"
                      value={(b.gifts ?? []).join(" | ")}
                      onChange={(e) => {
                        const list = e.target.value
                          .split("|")
                          .map((s) => s.trim())
                          .filter(Boolean);

                        updateBundle(i, "gifts", list);

                        // 🔒 si plus AUCUN cadeau (texte + réel) => efface giftsValue pour éviter "0,00 € offerts"
                        const noTextGifts = list.length === 0;
                        const noRealGifts = (b.giftItems?.length ?? 0) === 0;
                        if (noTextGifts && noRealGifts) {
                          updateBundle(i, "giftsValue", undefined as unknown as number);
                        }
                      }}
                    />
                    <p className="text-[11px] text-gray-500 mt-1">
                      3 max pour rester lisible.
                    </p>
                  </div>
                </div>
                {/* /FOMO */}

                {/* —— Cadeaux réels (produits) —— */}
                <div className="col-span-12">
                  <Label className="text-xs">Cadeaux (produits réels)</Label>
                  <GiftPicker
                    shopId={shopId}
                    mainPrice={parseFloat(price || "0") || 0}
                    items={b.giftItems}
                    onChange={(next) => {
                      const trimmed = Array.isArray(next) ? next.slice(0, 3) : [];
                      updateBundle(i, "giftItems", trimmed);

                      // 🔒 si plus AUCUN cadeau (réel + texte) => efface giftsValue
                      const noRealGifts = trimmed.length === 0;
                      const noTextGifts = (b.gifts?.length ?? 0) === 0;
                      if (noRealGifts && noTextGifts) {
                        updateBundle(i, "giftsValue", undefined as unknown as number);
                      }
                    }}
                  />
                </div>

                <div className="col-span-6 flex items-center gap-2 mt-1">
                  <input
                    type="radio"
                    name="default_bundle"
                    checked={defaultBundle === b.id}
                    onChange={() => setDefaultBundle(b.id)}
                    className="accent-[#00c292]"
                  />
                  <span className="text-sm text-gray-700">
                    Définir comme offre par défaut
                  </span>
                </div>
                <div className="col-span-6 flex justify-end">
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => removeBundle(i)}
                  >
                    <Trash2 className="w-4 h-4 mr-1" /> Retirer
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* —— Options avancées —— */}
        {!showAdvanced && (
          <div
            className="text-sm text-[#008060] underline cursor-pointer mb-2"
            onClick={() => setShowAdvanced(true)}
          >
            Afficher les options avancées
          </div>
        )}
        {showAdvanced && (
          <motion.div
            ref={advancedRef}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={{ duration: 0.33, ease: "easeOut" }}

            className="mb-3"
          >
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mb-2"
            />

            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <Label>Prix barré (legacy) (€)</Label>
                <Input
                  type="number"
                  value={oldPrice}
                  onChange={(e) => setOldPrice(e.target.value)}
                />
              </div>
              <div>
                <Label>Couleur (legacy)</Label>
                <Input value={color} onChange={(e) => setColor(e.target.value)} />
              </div>
            </div>

            <Label>Tailles / dimensions (legacy CSV)</Label>
            <Input
              value={sizesLegacy}
              onChange={(e) => setSizesLegacy(e.target.value)}
              className="mb-2"
              placeholder="36,37,38 / ou 19x12x7 cm"
            />

            <Label>URL Source</Label>
            <Input
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              className="mb-2"
            />

            <div className="grid grid-cols-2 gap-2 mb-2">
              <div>
                <Label>Prix fournisseur (€)</Label>
                <Input
                  type="number"
                  value={supplierPrice}
                  onChange={(e) => setSupplierPrice(e.target.value)}
                />
              </div>
              <div>
                <Label>Fournisseur</Label>
                <Input
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                />
              </div>
            </div>

            <Label>Genre</Label>
            <select
              className="w-full rounded-full border-[#c2eedb] mb-2"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            >
              <option value="">Sélectionnez...</option>
              <option value="male">Homme</option>
              <option value="female">Femme</option>
              <option value="unisex">Unisexe</option>
            </select>

            <Label>Sous-catégorie</Label>
            <select
              className="w-full rounded-full border-[#c2eedb] mb-2"
              value={subCategory}
              onChange={(e) => setSubCategory(e.target.value)}
            >
              <option value="">Sélectionnez une sous-catégorie...</option>
              {SUB_CATEGORIES?.map?.((cat: string) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </motion.div>
        )}

        {/* Submit */}
        <Button
          type="submit"
          className={`mt-4 w-full text-lg py-2 rounded-full shadow font-bold transition-all ${
            loading
              ? "opacity-60 pointer-events-none"
              : "bg-[#00c292] hover:bg-[#008060] text-white"
          }`}
          disabled={loading}
        >
          {loading
            ? initialData?.id
              ? "Modification…"
              : "Ajout en cours…"
            : initialData?.id
            ? "Modifier"
            : "Ajouter le produit"}
        </Button>

        {error && (
          <p className="text-red-500 font-medium mt-2 text-center">❌ {error}</p>
        )}
        {success && (
          <div className="flex items-center justify-center gap-2 text-[#00c292] mt-2 animate-bounce-in">
            <CheckCircle2 size={20} />{" "}
            <span>Produit {initialData?.id ? "modifié" : "ajouté"} !</span>
          </div>
        )}
      </form>

      {/* Aperçu produit à droite */}
      <motion.div
        className="product-preview-card flex-1 min-w-[300px] max-w-[340px] bg-[#f7faf9] rounded-r-2xl p-7 ml-0 xl:ml-6 mt-6 xl:mt-0 flex flex-col items-center shadow-lg"
        initial={{ opacity: 0, x: 64 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 64 }}
        transition={{ duration: 0.33, ease: "easeOut" }}
      >
        <div className="font-bold text-[#00c292] text-lg mb-4">Aperçu</div>
        <div className="w-28 h-28 bg-white rounded-xl shadow flex items-center justify-center mb-3">
          {preview.image ? (
            <img
              src={preview.image}
              className="object-cover w-28 h-28 rounded-xl"
              alt="preview"
            />
          ) : (
            <span className="opacity-40 text-5xl">📦</span>
          )}
        </div>
        <div className="font-semibold text-[#008060] text-xl mb-1">
          {preview.name}
        </div>
        <div className="text-xs text-[#00c292] mb-1">{preview.brand}</div>
        <div className="text-[#00c292] text-lg font-bold">{preview.price}</div>
        <div className="text-xs text-gray-500">
          Stock : <span className="font-semibold">{preview.stock}</span>
        </div>
        <div className="text-xs text-gray-500">Catégorie : {preview.category}</div>
        <div className="text-xs text-gray-500 mb-2">
          Sous-catégorie : {preview.sub_category}
        </div>

        {variants.length > 0 && (
          <div className="mt-2 flex gap-2 items-center flex-wrap">
            {variants.slice(0, 5).map((v, i) => (
              <span
                key={v.id || i}
                className="w-5 h-5 rounded-full border border-gray-300"
                style={{ backgroundColor: v.swatch || "#ccc" }}
                title={v.label}
              />
            ))}
            {variants.length > 5 && (
              <span className="text-xs text-gray-500">
                +{variants.length - 5}
              </span>
            )}
          </div>
        )}
      </motion.div>

      <style jsx global>{`
        .custom-scroll::-webkit-scrollbar {
          width: 7px;
          background: #eee;
          border-radius: 8px;
        }
        .custom-scroll::-webkit-scrollbar-thumb {
          background: #00c29288;
          border-radius: 8px;
        }
      `}</style>
    </div>
  );
}
