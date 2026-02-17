"use client";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import gsap from "gsap";
import { useEffect, useRef, useState } from "react";

/* ---------- GENDER normalisation ---------- */
type GenderCanon = "homme" | "femme" | "unisexe";
const GENDER_CANON: GenderCanon[] = ["homme", "femme", "unisexe"];
const GENDER_LABEL: Record<GenderCanon, string> = {
  homme: "Homme",
  femme: "Femme",
  unisexe: "Unisexe",
};
// toutes les variantes possibles → canon
const GENDER_SYNONYMS: Record<string, GenderCanon> = {
  male: "homme",
  masculin: "homme",
  man: "homme",
  m: "homme",
  h: "homme",

  female: "femme",
  feminin: "femme",
  féminine: "femme",
  woman: "femme",
  f: "femme",

  unisex: "unisexe",
  "uni-sex": "unisexe",
  mixte: "unisexe",
  u: "unisexe",
  uni: "unisexe",
  unisexe: "unisexe",
};

function normalizeGender(input: unknown): GenderCanon | null {
  if (input == null) return null;
  const s = String(input).trim().toLowerCase();
  if (!s) return null;
  if ((GENDER_CANON as readonly string[]).includes(s)) return s as GenderCanon;
  return GENDER_SYNONYMS[s] ?? null;
}

export default function ProductDrawer({
  open,
  onOpenChange,
  product,
  onSave,
  onDelete,
  loading = false,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  product: any;
  onSave?: (fields: any) => Promise<void>;
  onDelete?: () => void;
  loading?: boolean;
}) {
  const [fields, setFields] = useState<any>(product || {});
  const scrollableRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (product) {
      setFields((prev: any) => ({
        ...product,
        // dès l’ouverture, on remet le gender sur la valeur canon (ou vide)
        gender: normalizeGender(product.gender) ?? "",
      }));
    }
  }, [product]);

  // GSAP ouverture drawer
  useEffect(() => {
    if (open && scrollableRef.current) {
      gsap.fromTo(
        scrollableRef.current,
        { opacity: 0, x: 80 },
        { opacity: 1, x: 0, duration: 0.4, ease: "power2.out" }
      );
    }
  }, [open]);

  // GSAP sticky header (ombre quand tu scrolles)
useEffect(() => {
  const el = scrollableRef.current;
  const hdr = headerRef.current;
  if (!el || !hdr) return;

  const handleScroll = () => {
    const scroller = scrollableRef.current;
    const header = headerRef.current;
    if (!scroller || !header) return;

    if (scroller.scrollTop > 12) {
      gsap.to(header, { boxShadow: "0 2px 12px rgba(0,0,0,0.08)", duration: 0.2 });
    } else {
      gsap.to(header, { boxShadow: "0 0px 0px rgba(0,0,0,0)", duration: 0.2 });
    }
  };

  el.addEventListener("scroll", handleScroll);
  handleScroll(); // sync l’ombre au premier rendu

  return () => {
    el.removeEventListener("scroll", handleScroll);
  };
}, [open]);

  if (!product) return null;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const fieldValue = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    setFields((f: any) => ({
      ...f,
      [name]: fieldValue,
    }));
  };

  const handleSave = async () => {
    const normalized = {
      ...fields,
      // n’envoie jamais "male"/"female"/"unisex" à la DB (enum error)
      gender: normalizeGender(fields.gender) ?? null,
    };
    if (onSave) await onSave(normalized);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        className={`
          w-full max-w-md h-full
          md:fixed md:right-0 md:top-0 md:bottom-0 md:w-[420px] md:max-w-full
          md:rounded-l-2xl md:shadow-2xl
          p-0 z-[60] bg-white dark:bg-neutral-900 transition-all
          flex flex-col h-full min-h-0
        `}
        style={{ height: "100dvh", maxHeight: "100dvh" }}
      >
        {/* Header sticky animé */}
        <div
          ref={headerRef}
          className={`
            sticky top-0 z-20 bg-white/90 dark:bg-neutral-900/90
            backdrop-blur px-4 sm:px-8 pt-5 pb-4
            border-b border-[#f3f3f3]
            transition-shadow
          `}
        >
          <DrawerTitle className="text-2xl font-bold mb-2">
            {fields.name || "Modifier le produit"}
          </DrawerTitle>
          <DrawerDescription className="mb-0 text-gray-400">
            Modifie les informations du produit, puis sauvegarde.
          </DrawerDescription>
        </div>

        {/* Zone scrollable principale */}
        <div
          ref={scrollableRef}
          className="flex-1 min-h-0 w-full mx-auto flex flex-col overflow-y-auto p-4 sm:p-8"
        >
          <div className="flex flex-col gap-4 flex-1 mt-1">
            {/* Nom */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Nom</label>
              <Input name="name" value={fields.name || ""} onChange={handleChange} className="bg-[#f7f4ef] border-none focus:ring-2 focus:ring-[#bfa46f]" />
            </div>
            {/* Slug */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Slug (URL)</label>
              <Input name="slug" value={fields.slug || ""} onChange={handleChange} className="bg-[#f4f4f4] border-none" />
            </div>
            {/* Prix */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <label className="font-semibold text-xs text-gray-500 mb-1 block">Prix</label>
                <Input name="price" type="number" value={fields.price || ""} onChange={handleChange} min={0} className="bg-[#f7f4ef] border-none" />
              </div>
              <div className="flex-1">
                <label className="font-semibold text-xs text-gray-500 mb-1 block">Prix flash</label>
                <Input name="price_flash" type="number" value={fields.price_flash || ""} onChange={handleChange} min={0} className="bg-[#fff4f4] border-none" />
              </div>
              <div className="flex-1">
                <label className="font-semibold text-xs text-gray-500 mb-1 block">Ancien prix</label>
                <Input name="old_price" type="number" value={fields.old_price || ""} onChange={handleChange} min={0} className="bg-[#f4f4f7] border-none" />
              </div>
            </div>
            {/* Fin Vente Flash */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Fin Vente Flash</label>
              <Input
                name="flash_ends_at"
                type="datetime-local"
                value={fields.flash_ends_at ? new Date(fields.flash_ends_at).toISOString().slice(0, 16) : ""}
                onChange={e => setFields((f: any) => ({
                  ...f,
                  flash_ends_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                }))}
                className="bg-[#fff9e6] border-none"
              />
            </div>
            {/* Marque */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Marque</label>
              <Input name="brand" value={fields.brand || ""} onChange={handleChange} className="bg-[#f7f4ef] border-none" />
            </div>
            {/* Stock */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Stock</label>
              <Input name="stock" type="number" value={fields.stock || ""} onChange={handleChange} min={0} className="bg-[#f7f4ef] border-none" />
            </div>
            {/* Couleur */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Couleur</label>
              <Input name="color" value={fields.color || ""} onChange={handleChange} className="bg-[#f7f4ef] border-none" />
            </div>

            {/* Genre (normalisé) */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Genre</label>
              <select
                name="gender"
                value={normalizeGender(fields.gender) ?? ""}
                onChange={handleChange}
                className="bg-[#f7f4ef] border-none rounded px-2 py-2 w-full"
              >
                <option value="">--</option>
                {GENDER_CANON.map((g) => (
                  <option key={g} value={g}>
                    {GENDER_LABEL[g]}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-400">
                Seules les valeurs {GENDER_CANON.join(" / ")} sont envoyées à la base.
              </p>
            </div>

            {/* Tailles */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Tailles (JSON, ex: ["S","M","L"])</label>
              <Input name="sizes" value={fields.sizes || ""} onChange={handleChange} className="bg-[#f7f4ef] border-none" />
            </div>

            {/* Description */}
            <div>
              <label className="font-semibold text-xs text-gray-500 mb-1 block">Description</label>
              <Textarea name="description" value={fields.description || ""} onChange={handleChange} rows={4} className="bg-[#f7f4ef] border-none" />
            </div>
          </div>
        </div>

        {/* Boutons */}
        <div className="border-t p-4 flex flex-wrap gap-2 bg-white dark:bg-neutral-900 sticky bottom-0 z-10">
          <Button onClick={handleSave} disabled={loading} className="bg-[#bfa46f] hover:bg-[#a18d5b] text-white flex-1">
            {loading ? "Enregistrement..." : "Sauvegarder"}
          </Button>
          {onDelete && (
            <Button variant="destructive" onClick={onDelete} className="flex-1">
              Supprimer
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
            Fermer
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
