"use client";
import { useState, useEffect, useRef } from "react";
import { UploadCloud, Trash2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gsap } from "gsap";

export default function ProductUploader({ onSuccess }: { onSuccess?: () => void }) {
  // Champs principaux
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [shopId, setShopId] = useState("");
  const [shops, setShops] = useState<{ id: string, name: string }[]>([]);

  // Avancés
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [slug, setSlug] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [supplierPrice, setSupplierPrice] = useState("");
  const [color, setColor] = useState("");
  const [sizes, setSizes] = useState("");
  const [gender, setGender] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [description, setDescription] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  // Prévisualisation live
  const [previewData, setPreviewData] = useState<any>(null);

  // States techniques
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GSAP refs
  const advancedRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Récup shops/cat
  useEffect(() => {
    fetch("/api/shops")
      .then(res => res.json())
      .then(data =>
        setShops(Array.isArray(data) ? data.map((shop: any) => ({ id: shop.id, name: shop.name })) : [])
      );
    fetch("/api/categories/root")
      .then(res => res.json())
      .then(data =>
        setCategories(Array.isArray(data) ? data.map((cat: any) => ({ id: cat.id, name: cat.name })) : [])
      );
  }, []);

  // GSAP slide pour options avancées
  useEffect(() => {
    if (advancedRef.current) {
      gsap.to(advancedRef.current, {
        height: showAdvanced ? "auto" : 0,
        opacity: showAdvanced ? 1 : 0,
        duration: 0.5,
        ease: "power2.out",
        onStart: () => {
          if (showAdvanced) advancedRef.current!.style.display = "block";
        },
        onComplete: () => {
          if (!showAdvanced) advancedRef.current!.style.display = "none";
        },
      });
    }
  }, [showAdvanced]);

  // Animation form/previews
  useEffect(() => {
    if (formRef.current)
      gsap.fromTo(formRef.current, { opacity: 0, x: 48 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" });
    if (previewRef.current)
      gsap.fromTo(previewRef.current, { opacity: 0, x: 48 }, { opacity: 1, x: 0, duration: 0.7, delay: 0.2, ease: "power3.out" });
  }, []);

  // Mise à jour preview live
  useEffect(() => {
    setPreviewData({
      name,
      brand,
      price,
      oldPrice,
      supplierPrice,
      stock,
      category: categories.find(c => c.id === categoryId)?.name,
      color,
      sizes,
      gender,
      subCategory,
      supplierName,
      description,
      images: previewUrls,
    });
  }, [name, brand, price, oldPrice, supplierPrice, stock, categoryId, color, sizes, gender, subCategory, supplierName, description, previewUrls, categories]);

  // Drag'n drop img
  const handleImageDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith("image/"));
    updateImageList([...images, ...files]);
  };
  const updateImageList = (newImages: File[]) => {
    setImages(newImages);
    setPreviewUrls(newImages.map((file) => URL.createObjectURL(file)));
  };
  const removeImage = (index: number) => {
    const updated = [...images];
    updated.splice(index, 1);
    updateImageList(updated);
  };

  // Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null); setSuccess(false);

    // Validation simple
    if (!shopId) return setError("Merci de sélectionner une boutique.");
    if (!name || !brand || !price || !stock || !categoryId || images.length === 0)
      return setError("Tous les champs requis doivent être remplis.");

    const form = new FormData();
    form.append("name", name);
    form.append("brand", brand);
    form.append("price", price);
    form.append("old_price", oldPrice);
    form.append("supplier_price", supplierPrice);
    form.append("stock", stock);
    form.append("shop_id", shopId);
    form.append("category_id", categoryId);
    form.append("slug", slug);
    form.append("color", color);
    form.append("sizes", sizes);
    form.append("gender", gender);
    form.append("sub_category", subCategory);
    form.append("supplier_name", supplierName);
    form.append("description", description);
    form.append("source_url", sourceUrl);
    images.forEach((file) => form.append("images", file));
    setLoading(true);

    const res = await fetch("/api/dashboard/upload-product", { method: "POST", body: form });
    const json = await res.json();
    setLoading(false);
    if (json.success) {
      setName(""); setBrand(""); setPrice(""); setOldPrice(""); setSupplierPrice("");
      setStock(""); setColor(""); setSizes(""); setSubCategory(""); setSupplierName("");
      setGender(""); setSlug(""); setDescription(""); setSourceUrl("");
      setCategoryId(""); setImages([]); setPreviewUrls([]); setShopId("");
      setSuccess(true);
      setTimeout(() => setSuccess(false), 1300);
      onSuccess?.();
    } else {
      setError(json.error || "Erreur inattendue");
    }
  };

  return (
    <div className="flex flex-col xl:flex-row gap-6 w-full">
      {/* -- Formulaire -- */}
      <aside
        ref={formRef}
        className="w-full max-w-xl bg-white/80 shadow-2xl rounded-2xl border-l-4 border-[#00c292] glass backdrop-blur-2xl px-5 py-7 flex flex-col"
      >
        <form onSubmit={handleSubmit} autoComplete="off" className="w-full space-y-3">
          <div className="flex items-center gap-2 mb-2 text-[#00c292] font-bold text-xl">
            <UploadCloud size={26} />
            Ajouter un produit
          </div>
          {/* Bloc 1 - Essentiel */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Nom <span className="text-red-500">*</span></Label>
              <Input value={name} onChange={e => setName(e.target.value)} required />
            </div>
            <div>
              <Label>Marque <span className="text-red-500">*</span></Label>
              <Input value={brand} onChange={e => setBrand(e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Prix (€) <span className="text-red-500">*</span></Label>
              <Input type="number" value={price} onChange={e => setPrice(e.target.value)} required />
            </div>
            <div>
              <Label>Stock <span className="text-red-500">*</span></Label>
              <Input type="number" value={stock} onChange={e => setStock(e.target.value)} required />
            </div>
          </div>
          <div>
            <Label>Boutique <span className="text-red-500">*</span></Label>
            <select value={shopId} onChange={e => setShopId(e.target.value)} required className="w-full rounded-full border-[#c2eedb]">
              <option value="">Sélectionnez une boutique...</option>
              {shops.map(shop => <option key={shop.id} value={shop.id}>{shop.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Catégorie <span className="text-red-500">*</span></Label>
            <select value={categoryId} onChange={e => setCategoryId(e.target.value)} required className="w-full rounded-full border-[#c2eedb]">
              <option value="">Sélectionnez une catégorie...</option>
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Images <span className="text-red-500">*</span></Label>
            <div
              onDragOver={e => e.preventDefault()}
              onDrop={handleImageDrop}
              className="w-full border-2 border-dashed border-[#c2eedb] hover:border-[#00c292] rounded-xl p-3 text-center cursor-pointer bg-white/60 transition"
            >
              <UploadCloud className="mx-auto mb-1 text-[#00c292]" size={24} />
              <p className="text-xs text-[#008060]">Glissez-déposez ou cliquez</p>
              <Input
                type="file"
                multiple
                accept="image/*"
                className="mt-2"
                onChange={e => updateImageList(Array.from(e.target.files || []))}
              />
              {previewUrls.length > 0 && (
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {previewUrls.map((url, i) => (
                    <div key={i} className="relative">
                      <img src={url} className="w-full h-16 object-cover rounded shadow" alt="preview" />
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-[#d0001f] text-white"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Options avancées - slide GSAP */}
          <Button
            type="button"
            className="my-2 text-[#00c292] underline px-0"
            onClick={() => setShowAdvanced(v => !v)}
          >
            {showAdvanced ? "Masquer les options avancées" : "Afficher les options avancées"}
          </Button>
          <div
            ref={advancedRef}
            style={{ height: 0, overflow: "hidden", opacity: 0, display: "none", transition: "all .5s" }}
            className="space-y-2"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Prix barré (€)</Label>
                <Input type="number" value={oldPrice} onChange={e => setOldPrice(e.target.value)} />
              </div>
              <div>
                <Label>Prix fournisseur (€)</Label>
                <Input type="number" value={supplierPrice} onChange={e => setSupplierPrice(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Slug</Label>
                <Input value={slug} onChange={e => setSlug(e.target.value)} />
              </div>
              <div>
                <Label>Couleur</Label>
                <Input value={color} onChange={e => setColor(e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Tailles (ex: 36,37,38)</Label>
              <Input value={sizes} onChange={e => setSizes(e.target.value)} />
            </div>
            <div>
              <Label>Genre</Label>
              <select value={gender} onChange={e => setGender(e.target.value)} className="w-full rounded-full border-[#c2eedb]">
                <option value="">Sélectionnez…</option>
                <option value="Femme">Femme</option>
                <option value="Homme">Homme</option>
                <option value="Unisexe">Unisexe</option>
              </select>
            </div>
            <div>
              <Label>Sous-catégorie</Label>
              <Input value={subCategory} onChange={e => setSubCategory(e.target.value)} />
            </div>
            <div>
              <Label>Nom fournisseur</Label>
              <Input value={supplierName} onChange={e => setSupplierName(e.target.value)} />
            </div>
            <div>
              <Label>Description</Label>
              <Input value={description} onChange={e => setDescription(e.target.value)} />
            </div>
            <div>
              <Label>URL source</Label>
              <Input value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} />
            </div>
          </div>

          <Button
            type="submit"
            className={`mt-4 w-full text-lg py-2 rounded-full shadow font-bold transition-all ${
              loading ? "opacity-60 pointer-events-none" : "bg-[#00c292] hover:bg-[#008060] text-white"
            }`}
            disabled={loading}
          >
            {loading ? "Ajout en cours..." : "Ajouter le produit"}
          </Button>
          {error && <p className="text-red-500 font-medium mt-2 text-center">❌ {error}</p>}
          {success && (
            <div className="flex items-center justify-center gap-2 text-[#00c292] mt-4 animate-bounce-in">
              <CheckCircle2 size={20} /> <span>Produit ajouté !</span>
            </div>
          )}
        </form>
      </aside>

      {/* -- Preview live à droite -- */}
      <aside
        ref={previewRef}
        className="hidden xl:flex flex-col min-w-[320px] max-w-xs bg-white/95 rounded-2xl shadow-lg border border-[#c2eedb] ml-4 py-6 px-5"
      >
        <div className="text-[#00c292] font-bold text-lg mb-3">Aperçu</div>
        <div className="flex flex-col items-center gap-2">
          {previewData?.images?.[0] ? (
            <img
              src={previewData.images[0]}
              alt="preview"
              className="w-40 h-32 object-cover rounded-xl mb-2 shadow"
              style={{ border: "2px solid #e6f7f0" }}
            />
          ) : (
            <div className="w-40 h-32 flex items-center justify-center bg-[#e6f7f0] rounded-xl text-zinc-400 text-2xl mb-2">
              📦
            </div>
          )}
          <div className="font-bold text-[#008060] text-lg">{previewData?.name || "Nom du produit"}</div>
          <div className="text-xs text-[#666]">{previewData?.brand || "Marque"}</div>
          <div className="text-sm font-semibold text-[#00c292] mt-2">
            {previewData?.price ? `${previewData.price} €` : "Prix"}
            {previewData?.oldPrice && <span className="text-gray-400 ml-2 line-through">{previewData.oldPrice} €</span>}
          </div>
          {previewData?.supplierPrice && (
            <div className="text-xs text-gray-400">Prix fournisseur : {previewData.supplierPrice} €</div>
          )}
          <div className="text-xs text-[#008060] mt-2">Stock : {previewData?.stock || "-"}</div>
          <div className="text-xs text-[#008060]">Catégorie : {previewData?.category || "-"}</div>
          {previewData?.color && <div className="text-xs text-[#008060]">Couleur : {previewData.color}</div>}
          {previewData?.sizes && <div className="text-xs text-[#008060]">Tailles : {previewData.sizes}</div>}
          {previewData?.gender && <div className="text-xs text-[#008060]">Genre : {previewData.gender}</div>}
          {previewData?.subCategory && <div className="text-xs text-[#008060]">Sous-catégorie : {previewData.subCategory}</div>}
          {previewData?.supplierName && <div className="text-xs text-[#008060]">Fournisseur : {previewData.supplierName}</div>}
          {previewData?.description && (
            <div className="text-xs text-gray-500 border-t mt-2 pt-2">{previewData.description}</div>
          )}
        </div>
      </aside>
    </div>
  );
}
