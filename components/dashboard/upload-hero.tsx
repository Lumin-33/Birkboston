"use client";

import { useEffect, useRef, useState, useLayoutEffect } from "react";
import gsap from "gsap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface UploadHeroProps {
  shopId: string;
}

type HeroImage = {
  id: string;
  url: string;
  name?: string;
  position?: number;
};

export default function UploadHero({ shopId }: UploadHeroProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [images, setImages] = useState<HeroImage[]>([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");

  const imageRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const fetchImages = async () => {
    const res = await fetch(`/api/media/list-hero?shop_id=${encodeURIComponent(shopId)}`, {
      cache: "no-store",
    });
    const json = await res.json();
    setImages(Array.isArray(json?.data) ? json.data : []);
  };

  const fetchText = async () => {
    const res = await fetch(`/api/shops/${encodeURIComponent(shopId)}`, { cache: "no-store" });
    if (!res.ok) return;
    const shop = await res.json();
    const tm = shop?.settings?.tmHero || {};
    setTitle(typeof tm.title === "string" ? tm.title : "");
    setSubtitle(typeof tm.subtitle === "string" ? tm.subtitle : "");
  };

  useEffect(() => {
    fetchImages();
    fetchText();
  }, []);

  useLayoutEffect(() => {
    images.forEach((img) => {
      const el = imageRefs.current[img.id];
      if (el) {
        gsap.fromTo(
          el,
          { opacity: 0, scale: 0.85, y: 20 },
          { opacity: 1, scale: 1, y: 0, duration: 0.35, ease: "power2.out" }
        );
      }
    });
  }, [images]);

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
  };

  const upload = async () => {
    if (!file) return toast.error("Aucun fichier sélectionné");
    setIsUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("shop_id", shopId);

      const res = await fetch("/api/media/insert-hero", { method: "POST", body: fd });
      const json = await res.json();

      if (!res.ok || json?.error) throw new Error(json?.error || "Upload failed");

      toast.success("Image ajoutée");
      setFile(null);
      await fetchImages();
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de l’upload");
    } finally {
      setIsUploading(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Supprimer cette image ?")) return;
    try {
      const res = await fetch("/api/media/delete-hero", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (!res.ok || json?.error) throw new Error(json?.error || "Erreur suppression");
      toast.success("Image supprimée");
      fetchImages();
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de la suppression");
    }
  };

  const saveText = async () => {
    const res = await fetch(`/api/shops/${encodeURIComponent(shopId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        settings: { tmHero: { title, subtitle } },
      }),
    });
    const json = await res.json();
    if (!res.ok || json?.error) return toast.error(json?.error || "Échec de l’enregistrement");
    toast.success("Texte enregistré");
  };

  return (
    <div className="space-y-6">
      {/* Texte */}
      <div className="rounded-md border bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-base font-semibold">Texte du HERO</h3>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="tm-hero-title">Title</Label>
            <Input
              id="tm-hero-title"
              placeholder="Ex: Concerts — Septembre"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="tm-hero-subtitle">Subtitle</Label>
            <Input
              id="tm-hero-subtitle"
              placeholder="Votre mois en musique"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <div>
            <Button onClick={saveText}>Enregistrer le texte</Button>
          </div>
        </div>
      </div>

      {/* Upload */}
      <div className="rounded-md border bg-white p-4 shadow-sm">
        <h3 className="mb-3 text-base font-semibold">Slides du HERO</h3>
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="tm-hero-file">Image (JPEG/PNG)</Label>
            <Input id="tm-hero-file" type="file" accept="image/*" onChange={onFile} />
          </div>
          <div>
            <Button onClick={upload} disabled={isUploading}>
              {isUploading ? "Upload en cours..." : "Uploader"}
            </Button>
          </div>
        </div>
      </div>

      {/* Liste */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {images.map((img) => (
            <div
              key={img.id}
              ref={(el) => {
                imageRefs.current[img.id] = el;
              }}

              className="group relative overflow-hidden rounded-md border bg-white shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.name || ""} className="h-40 w-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/50 p-2 text-xs text-white">
                <span className="truncate">{img.name}</span>
                <button
                  onClick={() => remove(img.id)}
                  className="rounded bg-red-600 px-2 py-0.5 text-[11px] opacity-90 hover:opacity-100"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
