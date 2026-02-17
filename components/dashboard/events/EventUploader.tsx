//components/dashboard/events/EventUploader.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { UploadCloud, Trash2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { gsap } from "gsap";

export default function EventUploader({ onSuccess }: { onSuccess?: () => void }) {
  const [images, setImages] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [artist, setArtist] = useState("");
  const [slug, setSlug] = useState("");
  const [city, setCity] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [fromPrice, setFromPrice] = useState("");
  const [isOnSaleSoon, setIsOnSaleSoon] = useState(false);
  const [scarcity, setScarcity] = useState("");
  const [flags, setFlags] = useState({
    eTicket: false,
    collector: false,
    seatmap: false,
    resale: false,
  });

  const [shops, setShops] = useState<{ id: string; name: string }[]>([]);
  const [shopId, setShopId] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  // Récup shops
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

  // Anim entrée
  useEffect(() => {
    if (cardRef.current) {
      gsap.fromTo(cardRef.current, { opacity: 0, x: 48 }, { opacity: 1, x: 0, duration: 0.7 });
    }
  }, []);

  const updateImageList = (newImages: File[]) => {
    setImages(newImages);
    setPreviewUrls(newImages.map((f) => URL.createObjectURL(f)));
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
    if (!artist || !slug || !city || !venue || !fromPrice) {
      setError("Champs requis manquants.");
      return;
    }

    const form = new FormData();
    form.append("artist", artist);
    form.append("slug", slug);
    form.append("city", city);
    form.append("venue", venue);
    form.append("category", category);
    form.append("date_range", dateRange);
    form.append("from_price", fromPrice);
    form.append("shop_id", shopId);
    if (scarcity) form.append("scarcity", scarcity);

    form.append("is_on_sale_soon", String(isOnSaleSoon));
    form.append("flags", JSON.stringify(flags));

    images.forEach((file) => form.append("images", file));

    setLoading(true);
    setError(null);
    setSuccess(false);

    const res = await fetch("/api/dashboard/upload-event", { method: "POST", body: form });
    const json = await res.json();

    setLoading(false);
    if (json.success) {
      setSuccess(true);
      setArtist(""); setSlug(""); setCity(""); setVenue(""); setCategory(""); setDateRange(""); setFromPrice("");
      setIsOnSaleSoon(false); setScarcity(""); setFlags({ eTicket: false, collector: false, seatmap: false, resale: false });
      setImages([]); setPreviewUrls([]); setShopId("");
      onSuccess?.();
    } else {
      setError(json.error || "Erreur inattendue");
    }
  };

  return (
    <aside
      ref={cardRef}
      className="fixed right-0 top-20 z-30 w-full max-w-sm h-[calc(100vh-5rem)] px-4 py-7 bg-white/90 shadow-2xl rounded-l-2xl border-l-4 border-blue-500 backdrop-blur-2xl flex flex-col items-center"
    >
      <div className="flex items-center gap-2 mb-5 text-blue-600 font-bold text-xl">
        <UploadCloud size={26} />
        Ajouter un événement
      </div>

      <form onSubmit={handleSubmit} className="w-full space-y-2">
        {/* Shop */}
        <div>
          <Label>Boutique</Label>
          <select value={shopId} onChange={(e) => setShopId(e.target.value)} className="w-full rounded-full border px-3 py-2">
            <option value="">Sélectionnez…</option>
            {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Artiste *</Label>
            <Input value={artist} onChange={e => setArtist(e.target.value)} required />
          </div>
          <div>
            <Label>Slug *</Label>
            <Input value={slug} onChange={e => setSlug(e.target.value)} required />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Ville *</Label>
            <Input value={city} onChange={e => setCity(e.target.value)} required />
          </div>
          <div>
            <Label>Salle *</Label>
            <Input value={venue} onChange={e => setVenue(e.target.value)} required />
          </div>
        </div>

        <div>
          <Label>Catégorie</Label>
          <Input value={category} onChange={e => setCategory(e.target.value)} />
        </div>

        <div>
          <Label>Période (ex: 10-15 sept)</Label>
          <Input value={dateRange} onChange={e => setDateRange(e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Prix min (€) *</Label>
            <Input type="number" value={fromPrice} onChange={e => setFromPrice(e.target.value)} required />
          </div>
          <div>
            <Label>Rarete (%)</Label>
            <Input type="number" value={scarcity} onChange={e => setScarcity(e.target.value)} />
          </div>
        </div>

       {/* Flags */}
<div className="grid grid-cols-2 gap-2">
  <label className="flex items-center gap-2 text-sm">
    <input
      type="checkbox"
      checked={flags.eTicket}
      onChange={(e) => setFlags({ ...flags, eTicket: e.target.checked })}
    />
    eTicket
  </label>

  <label className="flex items-center gap-2 text-sm">
    <input
      type="checkbox"
      checked={flags.seatmap}
      onChange={(e) => setFlags({ ...flags, seatmap: e.target.checked })}
    />
    Choix sur plan
  </label>

  <label className="flex items-center gap-2 text-sm">
    <input
      type="checkbox"
      checked={flags.collector}
      onChange={(e) => setFlags({ ...flags, collector: e.target.checked })}
    />
    billetcollector™
  </label>

  <label className="flex items-center gap-2 text-sm">
    <input
      type="checkbox"
      checked={flags.resale}
      onChange={(e) => setFlags({ ...flags, resale: e.target.checked })}
    />
    Revente
  </label>
</div>


        <div className="flex items-center gap-2">
          <input type="checkbox" checked={isOnSaleSoon} onChange={(e) => setIsOnSaleSoon(e.target.checked)} />
          <span className="text-sm">Bientôt en vente</span>
        </div>

        {/* Images */}
        <div
          ref={dropRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            updateImageList([...images, ...Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"))]);
          }}
          className="w-full border-2 border-dashed rounded-xl p-4 text-center cursor-pointer mt-2"
        >
          <UploadCloud className="mx-auto mb-1 text-blue-500" size={28} />
          <p className="text-xs text-gray-500">Glissez-déposez des images ici</p>
          <Input type="file" multiple accept="image/*" onChange={e => updateImageList(Array.from(e.target.files || []))} />
          {previewUrls.length > 0 && (
            <div className="grid grid-cols-3 gap-2 mt-2">
              {previewUrls.map((url, i) => (
                <div key={i} className="relative">
                  <img src={url} className="w-full h-16 object-cover rounded shadow" />
                  <button type="button" onClick={() => removeImage(i)} className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full">
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-full mt-3">
          {loading ? "Ajout en cours…" : "Ajouter l’événement"}
        </Button>

        {success && (
          <div className="flex items-center justify-center gap-2 text-green-600 mt-2">
            <CheckCircle2 size={20} /> <span>Événement ajouté !</span>
          </div>
        )}
        {error && <p className="text-red-500 mt-2 text-center">{error}</p>}
      </form>
    </aside>
  );
}
