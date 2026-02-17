// components/dashboard/events/EditEventModal.tsx
"use client";

import { useMemo, useRef, useState, useCallback, useEffect } from "react";
import useSWR from "swr";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/components/ui/use-toast";
import { Tag, MapPin, Building2, CalendarDays, Sparkles, UploadCloud } from "lucide-react";
import AddSessionModal from "./AddSessionModal";

/* -----------------------------------------------------------
   Types
----------------------------------------------------------- */
export type EventRow = {
  id: string;
  artist: string;
  city: string | null;
  venue: string | null;
  slug: string;
  image?: string | null;
  image_url?: string | null;
  images?: string[] | null;
  from_price: number;
  scarcity: number | null;
  is_on_sale_soon: boolean;
  is_active: boolean;
  shop_id: string;
  category: string | null;
  date_range: string | null;
  flags?: any | null;
};

type Flags = { eTicket?: boolean; collector?: boolean; seatmap?: boolean; resale?: boolean };
const parseFlags = (v: any): Flags => {
  if (!v) return {};
  if (typeof v === "string") {
    try {
      return JSON.parse(v) || {};
    } catch {
      return {};
    }
  }
  if (typeof v === "object") return v || {};
  return {};
};

type SessionRow = {
  id: string;
  event_id: string;
  starts_at: string | null;
  starts_at_label: string | null;
  seatmap_url: string | null;
  categories: {
    id: string;
    name: string;
    price: number;
    is_sold_out?: boolean;
    sold_out_message?: string | null;
  }[];
  is_active: boolean;
};

/* -----------------------------------------------------------
   UI bits
----------------------------------------------------------- */
const SectionTitle = ({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) => (
  <div className="mt-1.5 mb-1.5 flex items-center gap-2 text-base font-semibold">
    {icon}
    <span>{children}</span>
  </div>
);

const Helper = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-1 text-[12px] text-muted-foreground">{children}</p>
);

const ChipCheck = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <label
    className={`cursor-pointer select-none rounded-full border px-3 py-1.5 text-sm transition
      ${checked ? "border-[#1261E1] bg-[#EAF3FF] text-[#0E51BD]" : "border-[#E5E7EB] hover:bg-gray-50"}`}
  >
    <input
      type="checkbox"
      className="sr-only"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
    />
    {label}
  </label>
);

/* -----------------------------------------------------------
   Fetcher SWR (no-store, sans polling)
----------------------------------------------------------- */
const fetcher = (url: string) =>
  fetch(url, { cache: "no-store" }).then(async (r) => {
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  });

/* -----------------------------------------------------------
   Component
----------------------------------------------------------- */
export default function EditEventModal({
  open,
  onOpenChange,
  event,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  event: EventRow;
  onSaved: (ev: EventRow) => void;
}) {
  // useToast retourne une FONCTION dans ton projet (pas { toast })
  const toast = useToast();

  const [form, setForm] = useState(() => ({
    artist: event.artist ?? "",
    city: event.city ?? "",
    venue: event.venue ?? "",
    slug: event.slug ?? "",
    image_url: event.image_url ?? event.image ?? "",
    from_price_eur: (event.from_price ?? 0) / 100,
    category: event.category ?? "",
    date_range: event.date_range ?? "",
    is_active: event.is_active ?? true,
    is_on_sale_soon: event.is_on_sale_soon ?? false,
    scarcity: event.scarcity ?? 0,
    flags: parseFlags(event.flags),
  }));

  // 🔄 Sync form when modal opens or event changes
  useEffect(() => {
    if (open && event) {
      setForm({
        artist: event.artist ?? "",
        city: event.city ?? "",
        venue: event.venue ?? "",
        slug: event.slug ?? "",
        image_url: event.image_url ?? event.image ?? "",
        from_price_eur: (event.from_price ?? 0) / 100,
        category: event.category ?? "",
        date_range: event.date_range ?? "",
        is_active: event.is_active ?? true,
        is_on_sale_soon: event.is_on_sale_soon ?? false,
        scarcity: event.scarcity ?? 0,
        flags: parseFlags(event.flags),
      });
    }
  }, [open, event]);

  // Upload d'image
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setUploading] = useState(false);
  const objectUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const onChange =
    (k: keyof typeof form) =>
    (e: any) => {
      let v = e?.target?.value;

      if (typeof v === "undefined") v = "";

      if (e?.target?.type === "number") {
        v = v === "" ? "" : Number(v);
      }

      if (typeof e === "boolean") v = e;

      setForm((f) => ({ ...f, [k]: v }));
    };

  const changed = true;

  const previewSrc = useMemo(() => {
    if (file) {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = URL.createObjectURL(file);
      return objectUrlRef.current;
    }
    return form.image_url || event.image_url || event.image || "";
  }, [file, form.image_url, event.image_url, event.image]);

  // cleanup objectURL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  // Etat local de la modale d'ajout
  const [addOpen, setAddOpen] = useState(false);

  // Sessions via SWR (clé nulle si modale fermée)
  const sessionsKey = open && event?.id ? `/api/dashboard/events/${event.id}/sessions` : null;

  const {
    data: sessions = [],
    isLoading: sessionsLoading,
    mutate: mutateSessions,
  } = useSWR<SessionRow[]>(sessionsKey, fetcher, {
    refreshInterval: 0,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 10000,
    keepPreviousData: true,
  });

  // 🔍 LOG : chaque fois que SWR reçoit de nouvelles sessions
  useEffect(() => {
    if (!sessionsKey) return;
    console.log("🟦 [SWR] sessions mises à jour pour", sessionsKey, sessions);
  }, [sessionsKey, sessions]);

  const reloadSessions = useCallback(() => {
    if (sessionsKey) {
      console.log("🔄 [SWR] reloadSessions() → revalidate", sessionsKey);
      mutateSessions();
    }
  }, [sessionsKey, mutateSessions]);

  const handleUpload = useCallback(async () => {
    if (!file) {
      toast({ title: "Aucun fichier", description: "Choisis une image à envoyer." });
      return;
    }
    if (!event?.id) {
      toast({
        title: "ID manquant",
        description: "Impossible d’associer l’upload à l’événement.",
        variant: "destructive",
      });
      return;
    }

    const MAX_MB = 10;
    if (file.size > MAX_MB * 1024 * 1024) {
      toast({
        title: "Fichier trop lourd",
        description: `La taille maximale est ${MAX_MB} Mo.`,
        variant: "destructive",
      });
      return;
    }
    if (!/^image\//i.test(file.type)) {
      toast({
        title: "Type non supporté",
        description: "Envoie une image (jpg/png/webp…)",
        variant: "destructive",
      });
      return;
    }

    try {
      setUploading(true);
      const fd = new FormData();
      fd.append("images", file, file.name || "upload.jpg");

      const res = await fetch(`/api/events/${encodeURIComponent(event.id)}/image`, {
        method: "POST",
        body: fd,
        headers: { "cache-control": "no-store" },
      });

      const raw = await res.text();
      let json: any = {};
      try {
        json = raw ? JSON.parse(raw) : {};
      } catch {}
      if (!res.ok) throw new Error(json?.error || json?.message || raw || res.statusText);

      const url =
        json?.url ||
        json?.publicUrl ||
        json?.public_url ||
        json?.image_url ||
        json?.imageUrl ||
        json?.data?.url ||
        json?.data?.publicUrl ||
        "";

      if (!url) throw new Error("URL non retournée par l’API");

      setForm((f) => ({ ...f, image_url: url }));
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";

      toast({ title: "Image mise à jour", description: "Le visuel de l’événement a été remplacé." });
    } catch (e: any) {
      toast({
        title: "Erreur upload",
        description: e?.message || "Impossible d’envoyer l’image.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  }, [file, event?.id, toast]);

  const deleteSession = useCallback(
    async (sid: string) => {
      if (!event?.id) return;
      if (!confirm("Supprimer cette séance ?")) return;

      console.log("🗑 [UI] deleteSession local sid=", sid);

      await mutateSessions(
        (prev) => (prev || []).filter((s) => s.id !== sid),
        { revalidate: false },
      );

      try {
        const res = await fetch(`/api/dashboard/events/${event.id}/sessions/${sid}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Delete failed");
        toast({ title: "Séance supprimée" });
        await mutateSessions(undefined, { revalidate: false });
      } catch (e) {
        console.error("❌ [deleteSession] error", e);
        toast({ title: "Erreur", description: "Suppression impossible", variant: "destructive" });
        await mutateSessions(undefined, { revalidate: false });
      }
    },
    [event?.id, mutateSessions, toast]
  );

  const save = useCallback(async () => {
    const payload = {
      artist: form.artist,
      city: form.city || null,
      venue: form.venue || null,
      slug: form.slug,
      image_url: form.image_url || null,

      from_price: Number.isFinite(Number(form.from_price_eur))
        ? Math.max(0, Math.round(Number(form.from_price_eur) * 100))
        : 0,

      category: form.category || null,
      date_range: form.date_range || null,
      is_active: !!form.is_active,
      is_on_sale_soon: !!form.is_on_sale_soon,

      scarcity: Number.isFinite(Number(form.scarcity))
        ? Number(form.scarcity)
        : 0,

      flags: form.flags || {},
    };

    console.log("🟦 [PATCH EVENT] payload envoyé =", payload);

    const res = await fetch(`/api/events/${encodeURIComponent(event.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      // pas grave
    }

    console.log("🟩 [PATCH EVENT] réponse brute =", json ?? text);

    if (!res.ok) {
      toast({
        title: "Erreur",
        description: "Impossible d’enregistrer l’événement.",
        variant: "destructive",
      });
      return;
    }

    const updated: EventRow = { ...event, ...payload };
    onSaved(updated);
    toast({ title: "Enregistré", description: "L’événement a été mis à jour." });
    onOpenChange(false);
  }, [event, form, onSaved, onOpenChange, toast]);
  const saveCategorySoldOut = useCallback(
    async (
      sId: string,
      cId: string,
      patch: { is_sold_out: boolean; sold_out_message?: string | null }
    ) => {
      console.log("🔥 [UI] saveCategorySoldOut() → start", { sId, cId, patch });

      try {
        console.log("📤 [UI] PATCH SOLDOUT →", {
          url: `/api/dashboard/events/${event.id}/sessions/${sId}/categories/${cId}/soldout`,
          body: patch,
        });

        const res = await fetch(
          `/api/dashboard/events/${event.id}/sessions/${sId}/categories/${cId}/soldout`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch),
          }
        );

        const json = await res.json().catch(() => null);

        console.log("📥 [UI] PATCH SOLDOUT réponse =", json);

        if (!res.ok || !json?.ok) {
          throw new Error(json?.error || "Update failed");
        }

        const updatedCats = json.categories;
        console.log("🟩 [UI] Categories retournées par le PATCH =", updatedCats);

        // 2️⃣ Mise à jour SWR avec exactement ce que la route renvoie
        mutateSessions(
          (prev) => {
            const next = (prev || []).map((ss) =>
              ss.id !== sId
                ? ss
                : {
                    ...ss,
                    categories: updatedCats,
                  }
            );
            console.log("🧠 [UI] SWR après merge local PATCH =", next);
            return next;
          },
          { revalidate: false }
        );

        // 3️⃣ Optionnel : revalidation GET /sessions pour être 100% aligné
        console.log("🔄 [UI] mutateSessions() → revalidate depuis PATCH SOLDOUT");
        await mutateSessions();

        toast({
          title: "Épuisement mis à jour",
          description: "La catégorie a été correctement enregistrée.",
        });
      } catch (e: any) {
        console.error("❌ [UI] saveCategorySoldOut error", e);

        toast({
          title: "Erreur",
          description: e?.message || "Impossible de mettre à jour la catégorie.",
          variant: "destructive",
        });

        console.log("🔄 [UI] mutateSessions() → revalidate après erreur PATCH SOLDOUT");
        await mutateSessions();
      }
    },
    [event.id, mutateSessions, toast]
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="
          w-screen sm:w-[96vw] sm:max-w-2xl p-0
          rounded-none sm:rounded-2xl
          h-[100dvh] sm:h-auto sm:max-h-[88vh]
          overflow-hidden grid grid-rows-[auto_1fr_auto]
        "
      >
        {/* Header */}
        <DialogHeader className="sticky top-0 z-10 border-b bg-white px-4 py-3 md:px-6 md:py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#1261E1]" />
            <DialogTitle>Modifier l’événement</DialogTitle>
          </div>
          <DialogDescription className="mt-0.5">Met à jour les informations principales.</DialogDescription>
        </DialogHeader>

        {/* Body */}
        <div className="overflow-y-auto overscroll-contain px-4 py-4 md:px-6 md:py-5 pb-28 sm:pb-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Infos principales */}
            <div className="sm:col-span-2">
              <SectionTitle icon={<Tag className="w-4 h-4 text-[#1261E1]" />}>Informations principales</SectionTitle>
            </div>

            <div>
              <Label>Artiste</Label>
              <Input value={form.artist} onChange={onChange("artist")} />
              <Helper>Nom d’affiche tel qu’il doit apparaître.</Helper>
            </div>
            <div>
              <Label>Slug</Label>
              <Input value={form.slug} onChange={onChange("slug")} />
              <Helper>Identifiant URL (modifiable).</Helper>
            </div>

            <div>
              <Label className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4" /> Ville
              </Label>
              <Input value={form.city} onChange={onChange("city")} />
            </div>
            <div>
              <Label className="flex items-center gap-1.5">
                <Building2 className="w-4 h-4" /> Lieu
              </Label>
              <Input value={form.venue} onChange={onChange("venue")} />
            </div>

            <div>
              <Label>Catégorie</Label>
              <Input value={form.category} onChange={onChange("category")} placeholder="CONCERT - POP" />
            </div>
            <div>
              <Label className="flex items-center gap-1.5">
                <CalendarDays className="w-4 h-4" /> Période (affichage)
              </Label>
              <Input value={form.date_range} onChange={onChange("date_range")} placeholder="Du 10 sept au 15 déc" />
            </div>

            {/* Image */}
            <div className="sm:col-span-2">
              <SectionTitle icon={<UploadCloud className="w-4 h-4 text-[#1261E1]" />}>
                Image de l’événement
              </SectionTitle>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <div className="shrink-0 w-full sm:w-44 h-44 overflow-hidden rounded border bg-muted/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {previewSrc ? (
                    <img src={previewSrc} alt="Aperçu" className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-sm text-muted-foreground">
                      Aucun visuel
                    </div>
                  )}
                </div>

                <div className="grow grid grid-cols-1 gap-2">
                  <div>
                    <Label className="text-xs">URL de l’image</Label>
                    <Input placeholder="https://…" value={form.image_url} onChange={onChange("image_url")} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 items-center">
                    <Input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                      aria-label="Uploader une image"
                    />
                    <Button onClick={handleUpload} disabled={!file || isUploading} className="w-full sm:w-auto">
                      {isUploading ? "Envoi…" : "Uploader"}
                    </Button>
                  </div>

                  <Helper>
                    Formats conseillés : JPG/PNG/WebP, ratio paysage (≈ 4:5 à 3:4). L’upload remplace directement l’URL.
                  </Helper>
                </div>
              </div>
            </div>

            {/* Prix / États */}
            <div>
              <Label>Prix dès (EUR)</Label>
              <Input type="number" step="1" value={form.from_price_eur} onChange={onChange("from_price_eur")} />
            </div>

            <div className="col-span-1 flex items-center gap-2">
              <Switch checked={form.is_active} onCheckedChange={onChange("is_active")} id="ev-act" />
              <Label htmlFor="ev-act" className="cursor-pointer">Actif</Label>
            </div>
            <div className="col-span-1 flex items-center gap-2">
              <Switch checked={form.is_on_sale_soon} onCheckedChange={onChange("is_on_sale_soon")} id="ev-soon" />
              <Label htmlFor="ev-soon" className="cursor-pointer">En vente bientôt</Label>
            </div>

            <div>
              <Label>Rareté (nombre)</Label>
              <Input type="number" value={form.scarcity ?? 0} onChange={onChange("scarcity")} />
            </div>

            {/* Badges */}
            <div className="sm:col-span-2">
              <SectionTitle>Options / Badges</SectionTitle>
              <div className="mt-1 flex flex-wrap gap-2">
                <ChipCheck
                  label="eTicket"
                  checked={!!form.flags?.eTicket}
                  onChange={(v) => setForm((f) => ({ ...f, flags: { ...(f.flags || {}), eTicket: v } }))}
                />
                <ChipCheck
                  label="Collector"
                  checked={!!form.flags?.collector}
                  onChange={(v) => setForm((f) => ({ ...f, flags: { ...(f.flags || {}), collector: v } }))}
                />
                <ChipCheck
                  label="Seatmap"
                  checked={!!form.flags?.seatmap}
                  onChange={(v) => setForm((f) => ({ ...f, flags: { ...(f.flags || {}), seatmap: v } }))}
                />
                <ChipCheck
                  label="Revente"
                  checked={!!form.flags?.resale}
                  onChange={(v) => setForm((f) => ({ ...f, flags: { ...(f.flags || {}), resale: v } }))}
                />
              </div>
              <Helper>Ces badges s’affichent aussi sur la Home (ex : Revente pour signaler les billets revendus).</Helper>
            </div>

            {/* Séances & catégories */}
            <div className="sm:col-span-2">
              <SectionTitle icon={<CalendarDays className="w-4 h-4 text-[#1261E1]" />}>
                Séances & catégories
              </SectionTitle>

              <div className="mt-2 mb-2 flex flex-col sm:flex-row gap-2">
                <Button type="button" onClick={() => setAddOpen(true)} className="rounded-full h-9 w-full sm:w-auto">
                  Ajouter une séance
                </Button>
                <Button type="button" variant="secondary" className="h-9 w-full sm:w-auto" onClick={reloadSessions}>
                  Rafraîchir
                </Button>
              </div>

              {sessionsLoading ? (
                <div className="text-sm text-muted-foreground">Chargement…</div>
              ) : sessions.length === 0 ? (
                <div className="text-sm text-muted-foreground">Aucune séance pour l’instant.</div>
              ) : (
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div key={s.id} className="border rounded-lg p-3 bg-white">
                      <div className="flex items-start sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">
                            {s.starts_at_label || "Séance"}
                            {s.is_active ? "" : " · (désactivée)"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {s.starts_at ? new Date(s.starts_at).toLocaleString("fr-FR") : "—"} • Seatmap : {s.seatmap_url || "—"}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button variant="destructive" size="sm" onClick={() => deleteSession(s.id)}>
                            Supprimer
                          </Button>
                        </div>
                      </div>

                      {Array.isArray(s.categories) && s.categories.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {s.categories.map((c) => (
                            <div key={c.id} className="flex flex-col gap-2 rounded-md border p-2 bg-gray-50/50">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="text-sm font-medium truncate">
                                    {c.name} — {(c.price / 100).toFixed(0)} €
                                  </div>
                                  {c.is_sold_out ? (
                                    <div className="text-xs text-red-600">Épuisé</div>
                                  ) : (
                                    <div className="text-xs text-emerald-600">Disponible</div>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-muted-foreground">Épuisé</span>
                                  <Switch
                                    checked={!!c.is_sold_out}
                                    onCheckedChange={(v) => {
                                      console.log("🎚 [UI] toggle is_sold_out", {
                                        sessionId: s.id,
                                        categoryId: c.id,
                                        old: c.is_sold_out,
                                        next: v,
                                      });

                                      mutateSessions(
                                        (prev) =>
                                          (prev || []).map((ss) =>
                                            ss.id !== s.id
                                              ? ss
                                              : {
                                                  ...ss,
                                                  categories: ss.categories.map((cc) =>
                                                    cc.id === c.id
                                                      ? { ...cc, is_sold_out: v }
                                                      : cc
                                                  ),
                                                }
                                          ),
                                        { revalidate: false }
                                      );
                                    }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <Input
                                  placeholder="Message (optionnel) – ex. 'Retour en stock bientôt'"
                                  value={c.sold_out_message ?? ""}
                                  onChange={async (e) => {
                                    const msg = e.target.value;

                                    console.log("✏️ [UI] change sold_out_message", {
                                      sessionId: s.id,
                                      categoryId: c.id,
                                      msg,
                                    });

                                    await mutateSessions(
                                      (prev) =>
                                        (prev || []).map((ss) =>
                                          ss.id !== s.id
                                            ? ss
                                            : {
                                                ...ss,
                                                categories: ss.categories.map((cc) =>
                                                  cc.id === c.id
                                                    ? { ...cc, sold_out_message: msg }
                                                    : cc
                                                ),
                                              }
                                        ),
                                      { revalidate: false }
                                    );
                                  }}
                                />

                                <Button
                                  size="sm"
                                  onClick={() => {
                                    console.log("💾 [UI] click Enregistrer pour catégorie", {
                                      sessionId: s.id,
                                      categoryId: c.id,
                                      current_is_sold_out: c.is_sold_out,
                                      current_msg: c.sold_out_message,
                                    });

                                    saveCategorySoldOut(s.id, c.id, {
                                      is_sold_out: !!c.is_sold_out,
                                      sold_out_message: c.sold_out_message ?? null,
                                    });
                                  }}
                                >
                                  Enregistrer
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <DialogFooter
          className="
            sticky bottom-0 z-10
            gap-2 border-t
            bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80
            shadow-[0_-6px_16px_rgba(0,0,0,.06)]
            px-4 py-3 md:px-6 md:py-4
            pb-[calc(env(safe-area-inset-bottom)+12px)]
          "
        >
          <Button variant="secondary" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Annuler
          </Button>
          <Button onClick={save} disabled={!changed} className="w-full sm:w-auto">
            Enregistrer
          </Button>
        </DialogFooter>
      </DialogContent>

      {/* Modale d’ajout de séance */}
      <AddSessionModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        eventId={event?.id ?? null}
        onSaved={() => mutateSessions()} // revalidate SWR
      />
    </Dialog>
  );
}
