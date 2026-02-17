//components/dashboard/products/ProductUploadForm.tsx
"use client";
import { useState, useEffect, useRef } from "react";
import { UploadCloud, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gsap } from "gsap";


// === Sidebar Ajout Produit (dynamique à droite, effet glassy) ===
export default function ProductUploader({ onSuccess }: { onSuccess?: () => void }) {
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [slug, setSlug] = useState("");
  const [price, setPrice] = useState("");
  const [oldPrice, setOldPrice] = useState("");
  const [stock, setStock] = useState("");
  const [color, setColor] = useState("");
  const [sizes, setSizes] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Nouvelle gestion boutique
  const [shops, setShops] = useState<{ id: string, name: string }[]>([]);
  const [shopId, setShopId] = useState("");

  const cardRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  // Récupération boutiques disponibles
  useEffect(() => {
    fetch("/api/shops")
      .then(res => res.json())
      .then(data =>
        setShops(
          Array.isArray(data)
            ? data.map((shop: any) => ({ id: shop.id, name: shop.name }))
            : []
        )
      );
  }, []);

  // Animation entrée
  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(cardRef.current, { opacity: 0, x: 48 }, { opacity: 1, x: 0, duration: 0.7, ease: "power3.out" });
    }
  }, []);
  // Animation drag zone
  useEffect(() => {
    const drop = dropRef.current;
    if (!drop) return;
    const onDragEnter = () => gsap.to(drop, { borderColor: "#00c292", boxShadow: "0 0 0 2px #00c292", duration: 0.2 });
    const onDragLeave = () => gsap.to(drop, { borderColor: "#e5e7eb", boxShadow: "none", duration: 0.2 });
    drop.addEventListener("dragenter", onDragEnter);
    drop.addEventListener("dragleave", onDragLeave);
    drop.addEventListener("drop", onDragLeave);
    return () => {
      drop.removeEventListener("dragenter", onDragEnter);
      drop.removeEventListener("dragleave", onDragLeave);
      drop.removeEventListener("drop", onDragLeave);
    };
  }, []);
  // Animation succès
  useEffect(() => {
    if (success && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { boxShadow: "0 0 0 0 #00c292" },
        { boxShadow: "0 0 0 12px #00c29244", duration: 0.5, yoyo: true, repeat: 1 }
      );
    }
  }, [success]);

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
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopId) {
      setError("Merci de sélectionner une boutique.");
      return;
    }
    if (!name || !slug || !price || !stock || images.length === 0) {
      setError("Tous les champs requis doivent être remplis.");
      return;
    }
    const form = new FormData();
    form.append("name", name);
    form.append("description", description);
    form.append("slug", slug);
    form.append("price", price);
    form.append("old_price", oldPrice);
    form.append("stock", stock);
    form.append("color", color);
    form.append("shop_id", shopId);
    if (sizes) form.append("sizes", JSON.stringify(sizes.split(",").map(s => s.trim()).filter(Boolean)));
    if (sourceUrl) form.append("source_url", sourceUrl);
    images.forEach((file) => form.append("images", file));
    setLoading(true);
    setSuccess(false);
    setError(null);
    const res = await fetch("/api/dashboard/upload-product", { method: "POST", body: form });
    const json = await res.json();
    setLoading(false);
    if (json.success) {
      setName(""); setDescription(""); setSlug(""); setPrice(""); setOldPrice("");
      setStock(""); setColor(""); setSizes(""); setSourceUrl("");
      setImages([]); setPreviewUrls([]); setShopId(""); setSuccess(true);
      setTimeout(() => setSuccess(false), 1300);
      onSuccess?.();
    } else {
      setError(json.error || "Erreur inattendue");
    }
  };

  return (
    <aside
      ref={cardRef}
      className="fixed right-0 top-20 z-30 w-full max-w-xs xl:max-w-xs h-[calc(100vh-5rem)] px-4 py-7 bg-white/80 shadow-2xl rounded-l-2xl border-l-4 border-[#00c292] glass backdrop-blur-2xl flex flex-col items-center"
      style={{ minWidth: 340 }}
    >
      <div className="flex items-center gap-2 mb-5 text-[#00c292] font-bold text-xl">
        <UploadCloud size={26} />
        Ajouter un produit
      </div>
      <form onSubmit={handleSubmit} autoComplete="off" className="w-full space-y-2">
        {/* Sélecteur de boutique */}
        <div>
          <Label>Boutique</Label>
          <select
            className="w-full rounded-full border border-[#c2eedb] px-4 py-2 text-[#008060] font-semibold bg-white/80 mb-1"
            value={shopId}
            onChange={e => setShopId(e.target.value)}
            required
          >
            <option value="">Sélectionnez une boutique...</option>
            {shops.map(shop => (
              <option key={shop.id} value={shop.id}>{shop.name}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Nom</Label>
            <Input value={name} onChange={e => setName(e.target.value)} required className="rounded-full border-[#c2eedb]" />
          </div>
          <div>
            <Label>Slug</Label>
            <Input value={slug} onChange={e => setSlug(e.target.value)} required className="rounded-full border-[#c2eedb]" />
          </div>
        </div>
        <div>
          <Label>Description</Label>
          <Input value={description} onChange={e => setDescription(e.target.value)} className="rounded-full border-[#c2eedb]" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Prix (€)</Label>
            <Input type="number" value={price} onChange={e => setPrice(e.target.value)} required className="rounded-full border-[#c2eedb]" />
          </div>
          <div>
            <Label>Prix barré (€)</Label>
            <Input type="number" value={oldPrice} onChange={e => setOldPrice(e.target.value)} className="rounded-full border-[#c2eedb]" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Stock</Label>
            <Input type="number" value={stock} onChange={e => setStock(e.target.value)} required className="rounded-full border-[#c2eedb]" />
          </div>
          <div>
            <Label>Couleur</Label>
            <Input value={color} onChange={e => setColor(e.target.value)} className="rounded-full border-[#c2eedb]" />
          </div>
        </div>
        <div>
          <Label>Tailles (ex: 36,37,38)</Label>
          <Input value={sizes} onChange={e => setSizes(e.target.value)} className="rounded-full border-[#c2eedb]" />
        </div>
        <div>
          <Label>URL Source</Label>
          <Input value={sourceUrl} onChange={e => setSourceUrl(e.target.value)} className="rounded-full border-[#c2eedb]" />
        </div>
        <div
          ref={dropRef}
          onDragOver={e => e.preventDefault()}
          onDrop={handleImageDrop}
          className="w-full border-2 border-dashed border-[#c2eedb] hover:border-[#00c292] rounded-xl p-4 text-center cursor-pointer mt-2 bg-white/60 transition"
        >
          <UploadCloud className="mx-auto mb-1 text-[#00c292]" size={28} />
          <p className="text-xs text-[#008060]">Glissez-déposez des images ici ou cliquez</p>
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
        <Button
          type="submit"
          className={`mt-3 w-full text-lg py-2 rounded-full shadow font-bold transition-all ${
            loading ? "opacity-60 pointer-events-none" : "bg-[#00c292] hover:bg-[#008060] text-white"
          }`}
          disabled={loading}
        >
          {loading ? "Ajout en cours..." : "Ajouter le produit"}
        </Button>
        {success && (
          <div className="flex items-center justify-center gap-2 text-[#00c292] mt-2 animate-bounce-in">
            <CheckCircle2 size={20} /> <span>Produit ajouté !</span>
          </div>
        )}
        {error && (
          <p className="text-red-500 font-medium mt-2 text-center">❌ {error}</p>
        )}
      </form>
    </aside>
  );
}