// components/dashboard/events/AddSessionModal.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { CalendarDays, Plus, Trash2 } from "lucide-react";

type CatRow = { id: string; name: string; price: number }; // price in cents

function slugify(s: string) {
  return s
    .normalize("NFD")
    // @ts-ignore - Unicode classes OK
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
}

export default function AddSessionModal({
  open,
  onClose,
  eventId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  eventId: string | null;
  onSaved?: () => void;
}) {
  const toast = useToast();

  // ---------- Form state ----------
  const [startsAt, setStartsAt] = useState<string>(""); // datetime-local
  const [startsAtLabel, setStartsAtLabel] = useState<string>("");
  const [seatmapUrl, setSeatmapUrl] = useState<string>("");

  const [cats, setCats] = useState<CatRow[]>([]);
  const [catName, setCatName] = useState("");
  const [catPrice, setCatPrice] = useState<string>("");

  const [saving, setSaving] = useState(false);

  const labelRef = useRef<HTMLInputElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const priceRef = useRef<HTMLInputElement | null>(null);

  // Focus doux à l'ouverture
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => labelRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  // Reset à la fermeture
  useEffect(() => {
    if (!open) {
      setStartsAt("");
      setStartsAtLabel("");
      setSeatmapUrl("");
      setCats([]);
      setCatName("");
      setCatPrice("");
    }
  }, [open]);

  // ---------- Catégories ----------
  const addDisabled = useMemo(() => {
    const p = Number((catPrice || "").replace(",", "."));
    return !(catName.trim().length > 0 && isFinite(p) && p > 0);
  }, [catName, catPrice]);

  const addCat = () => {
    if (addDisabled) return;
    const id = slugify(catName) || crypto.randomUUID();
    const price = Math.round(Number(catPrice.replace(",", ".")) * 100);

    setCats((arr) => {
      // dédoublonnage par id (même nom)
      const base = arr.filter((c) => c.id !== id);
      return [...base, { id, name: catName.trim(), price }];
    });

    setCatName("");
    setCatPrice("");
    nameRef.current?.focus();
  };

  const removeCat = (id: string) => setCats((arr) => arr.filter((c) => c.id !== id));

  // On n'impose pas les catégories pour ne pas changer ta logique côté BO
  const canSave = useMemo(
    () => !!eventId && !!startsAtLabel.trim() && !saving,
    [eventId, startsAtLabel, saving]
  );

  // ---------- Save ----------
  const save = async () => {
    if (!canSave || !eventId) return;

    setSaving(true);
    try {
      const body = {
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        starts_at_label: startsAtLabel.trim(),
        seatmap_url: seatmapUrl.trim() || null,
        categories: cats.map((c) => ({ id: c.id, name: c.name, price: c.price })),
      };

      const res = await fetch(`/api/dashboard/events/${eventId}/sessions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Erreur serveur");

      toast({ title: "Séance ajoutée", description: "La séance a été créée avec succès." });
      onSaved?.();
      onClose();
    } catch (e: any) {
      toast({
        title: "Impossible d’ajouter la séance",
        description: e?.message || "Vérifie les champs puis réessaie.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // ---------- UI ----------
  return (
    <Dialog open={open} onOpenChange={(v) => (v ? undefined : onClose())}>
      {/* Layout premium: header / body scrollable / footer sticky */}
      <DialogContent className="w-[96vw] max-w-md sm:max-w-xl p-0 rounded-xl sm:rounded-2xl max-h-[92vh] overflow-hidden grid grid-rows-[auto_1fr_auto]">
        <DialogHeader className="border-b bg-white px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#1261E1]" />
            <DialogTitle className="leading-none">Ajouter une séance</DialogTitle>
          </div>
          <DialogDescription className="mt-1 text-[12px] sm:text-sm">
            Optimisée mobile & desktop. L’étiquette visible est requise.
          </DialogDescription>
        </DialogHeader>

        {/* Body */}
        <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {/* Horodatage & Étiquette */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label className="text-sm">Horodatage (optionnel)</Label>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="h-11"
                aria-describedby="hint-datetime"
              />
              <p id="hint-datetime" className="mt-1 text-[12px] text-muted-foreground">
                Si vide, seule l’étiquette visible sera utilisée.
              </p>
            </div>
            <div>
              <Label className="text-sm">Étiquette visible *</Label>
              <Input
                ref={labelRef}
                placeholder="Ven. 27 Fév. · 20:00"
                value={startsAtLabel}
                onChange={(e) => setStartsAtLabel(e.target.value)}
                className="h-11"
                required
              />
            </div>
          </div>

          {/* Seatmap */}
          <div>
            <Label className="text-sm">Seatmap URL (optionnel)</Label>
            <Input
              placeholder="/seatmaps/accor-arena.jpeg"
              value={seatmapUrl}
              onChange={(e) => setSeatmapUrl(e.target.value)}
              className="h-11"
            />
          </div>

          {/* Catégories */}
          <div className="rounded-xl border bg-white p-3 sm:p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="font-medium">Catégories de billets</div>
              {cats.length > 0 && (
                <div className="text-xs text-muted-foreground">{cats.length} sélection(s)</div>
              )}
            </div>

            {/* Ligne d'ajout */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px_auto] sm:items-end">
              <div>
                <Label className="text-xs">Nom</Label>
                <Input
                  ref={nameRef}
                  placeholder="Catégorie Or / Fosse / Cat.1…"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="h-11"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !addDisabled) {
                      e.preventDefault();
                      priceRef.current?.focus();
                    }
                  }}
                />
              </div>
              <div>
                <Label className="text-xs">Prix (€)</Label>
                <Input
                  ref={priceRef}
                  placeholder="Ex: 75"
                  value={catPrice}
                  onChange={(e) => setCatPrice(e.target.value)}
                  inputMode="decimal"
                  pattern="[0-9]*[.,]?[0-9]*"
                  className="h-11"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !addDisabled) {
                      e.preventDefault();
                      addCat();
                    }
                  }}
                />
              </div>
              <Button
                type="button"
                onClick={addCat}
                disabled={addDisabled}
                className="h-11 sm:h-10 w-full sm:w-auto"
              >
                <Plus className="mr-2 h-4 w-4" />
                Ajouter
              </Button>
            </div>

            {/* Liste */}
            {cats.length > 0 && (
              <ul className="mt-3 space-y-2">
                {cats.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium">{c.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {(c.price / 100).toFixed(2)} €
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="h-9"
                      onClick={() => removeCat(c.id)}
                    >
                      <Trash2 className="mr-1.5 h-4 w-4" />
                      Retirer
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Footer sticky */}
        <DialogFooter className="gap-2 border-t bg-white px-4 py-3 sm:px-6 sm:py-4">
          <Button
            variant="secondary"
            onClick={onClose}
            className="w-full sm:w-auto h-11 sm:h-10"
            disabled={saving}
          >
            Annuler
          </Button>
          <Button
            onClick={save}
            disabled={!canSave}
            className="w-full sm:w-auto h-11 sm:h-10"
          >
            {saving ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
