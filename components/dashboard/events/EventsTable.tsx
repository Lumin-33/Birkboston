// components/dashboard/events/EventsTable.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import EditEventModal, { type EventRow } from "./EditEventModal";
import ConfirmDeleteEventModal from "./ConfirmDeleteEventModal";
import { useToast } from "@/components/ui/use-toast";
import { ChevronLeft, ChevronRight } from "lucide-react";

type Shop = { id: string; name: string };

function euroCents(v: number) {
  const n = Number.isFinite(v) ? v : 0;
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n / 100);
}

function getThumb(ev: EventRow) {
  const arr = (ev as any).images;
  const arr0 = Array.isArray(arr) ? (typeof arr[0] === "string" ? arr[0] : arr?.[0]?.url) : null;
  return ev.image_url ?? (ev as any).image ?? arr0 ?? "/images/error_404.png";
}

// Fallbacks d'ID au cas où l’API renvoie un autre nom de colonne
const pickId = (x: any): string | null =>
  (x?.id ?? x?.event_id ?? x?.eventId ?? x?.uid ?? null) && String(x.id ?? x.event_id ?? x.eventId ?? x.uid);

// --- petits helpers UI (aucun impact logique)
const Chip = ({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "blue" | "violet" | "green" | "rose" | "amber";
}) => {
  const tones: Record<string, string> = {
    default: "border-[#E5E7EB] bg-white text-gray-700",
    blue: "border-[#CDE6FF] bg-[#EAF7FF] text-[#1261E1]",
    violet: "border-[#E5D6FF] bg-[#F4EAFF] text-[#7E3AF2]",
    green: "border-[#C8F4E6] bg-[#E9FFF6] text-[#0F9D77]",
    rose: "border-[#FCA5A5] bg-[#FFF1F2] text-[#BE123C]",
    amber: "border-yellow-300 bg-[#FFF7E6] text-[#8A6D00]",
  };
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] ${tones[tone]}`}>{children}</span>;
};

export default function EventsTable() {
  const addToast = useToast();

  const [shops, setShops] = useState<Shop[]>([]);
  const [shopId, setShopId] = useState<string>("");
  const [q, setQ] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);
  const [items, setItems] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(false);

  const [editing, setEditing] = useState<EventRow | null>(null);
  const [deleting, setDeleting] = useState<EventRow | null>(null);

  // --- pagination (client)
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20); // options: 10 / 20 / 50 / 100

  useEffect(() => {
    fetch("/api/shops")
      .then((r) => r.json())
      .then((arr) => {
        const s = Array.isArray(arr) ? arr.map((x: any) => ({ id: x.id, name: x.name })) : [];
        setShops(s);
        if (!shopId && s.length) setShopId(s[0].id);
      })
      .catch(() => setShops([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = async () => {
    if (!shopId) return;
    setLoading(true);
    try {
      const pageSizeFetch = 200; // tu peux monter à 1000 si besoin
      let offset = 0;
      const all: any[] = [];

      // mappe le toggle vers le nouveau param status, garde l’ancien pour compat
      const status = onlyActive ? "active" : "all";

      for (let guard = 0; guard < 1000; guard++) {
        const url =
          `/api/events?shopId=${encodeURIComponent(shopId)}` +
          `&status=${status}` + // ✅ nouveau param
          (onlyActive ? `&isActive=true` : ``) + // ✅ compat
          (q ? `&q=${encodeURIComponent(q)}` : ``) +
          `&limit=${pageSizeFetch}&offset=${offset}`;

        const res = await fetch(url, { cache: "no-store" });
        const json = await res.json();

        // Supporte: {items: [...]}, {data: [...]}, ou [...]
        const rows: any[] = Array.isArray(json?.items)
          ? json.items
          : Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : [];

        if (rows.length) all.push(...rows);

        // Pagination robuste :
        const nextRaw = json?.next ?? json?.offset ?? null;
        const hasFullPage = rows.length === pageSizeFetch;

        if (nextRaw != null && Number.isFinite(Number(nextRaw))) {
          offset = Number(nextRaw);
        } else if (hasFullPage) {
          offset += rows.length;
        } else {
          break; // fin: pas de next et page incomplète
        }
      }

      const normalized: EventRow[] = all.map((r) => {
        const id = pickId(r) ?? r.slug ?? "";
        return { ...r, id } as EventRow;
      });

      setItems(normalized);
      setPage(1); // reset sur nouvelle recherche
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId, onlyActive]);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    load();
  };

  // pas de filtrage local : l’API gère via q / isActive|status
  const filtered = useMemo(() => items, [items]);

  // --- pagination client (fenêtrage)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  useEffect(() => {
    setPage((p) => Math.min(Math.max(1, p), totalPages));
  }, [totalPages]);
  const pageSlice = useMemo(() => filtered.slice((page - 1) * pageSize, page * pageSize), [filtered, page, pageSize]);

  const windowed = useMemo(() => {
    const around = 1;
    const arr: (number | string)[] = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= around) arr.push(i);
      else if (arr[arr.length - 1] !== "…") arr.push("…");
    }
    return arr;
  }, [page, totalPages]);

  const toggleActive = async (id: string, next: boolean) => {
    if (!id) {
      // @ts-ignore
      addToast({ title: "Échec", description: "ID manquant pour l’activation.", variant: "destructive" });
      return;
    }
    const prev = items;
    setItems(prev.map((x) => (x.id === id ? { ...x, is_active: next } : x)));
    const res = await fetch(`/api/events/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ is_active: next }),
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) {
      setItems(prev); // rollback
      // @ts-ignore
      addToast({ title: "Échec", description: "Impossible de changer l’état.", variant: "destructive" });
    } else {
      addToast({ title: next ? "Activé" : "Désactivé" });
    }
  };

  // --- rendu
  return (
    <div className="mt-8">
      {/* Barre de contrôle (sticky) */}
      <div className="sticky top-[64px] z-30 mb-4 rounded-md border bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 p-3 md:p-4 shadow-sm">
        <div className="flex flex-col gap-3 md:grid md:grid-cols-12 md:items-end md:gap-4">
          <div className="md:col-span-3">
            <Label>Boutique</Label>
            <select value={shopId} onChange={(e) => setShopId(e.target.value)} className="w-full rounded-md border px-3 py-2" aria-label="Sélectionner une boutique">
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={onSearch} className="md:col-span-4">
            <Label>Recherche</Label>
            <Input placeholder="artiste, ville, lieu…" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>

          <div className="md:col-span-2 flex items-center gap-2">
            <Switch checked={onlyActive} onCheckedChange={setOnlyActive} id="onlyActive" />
            <Label htmlFor="onlyActive" className="cursor-pointer">
              Actifs uniquement
            </Label>
          </div>

          <div className="md:col-span-3 flex items-center gap-2 md:justify-end">
            <div className="hidden sm:flex items-center gap-2">
              <Label className="text-sm">Par page</Label>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="rounded-md border px-2 py-1 text-sm"
                aria-label="Nombre d'éléments par page"
              >
                {[10, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <Button type="button" onClick={load} disabled={loading}>
              {loading ? "Chargement…" : "Rafraîchir"}
            </Button>
          </div>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          {filtered.length} résultat{filtered.length > 1 ? "s" : ""} • Page {page}/{totalPages}
        </div>
      </div>

      {/* ====== Desktop (Table) ====== */}
      <div className="hidden md:block rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Visuel</TableHead>
              <TableHead>Artiste</TableHead>
              <TableHead>Ville / Lieu</TableHead>
              <TableHead>Prix dès</TableHead>
              <TableHead>États</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageSlice.length === 0 && (
              <TableRow key="empty">
                <TableCell colSpan={6} className="py-8 text-center text-sm opacity-70">
                  {loading ? "Chargement…" : "Aucun résultat"}
                </TableCell>
              </TableRow>
            )}
            {pageSlice.map((ev, i) => (
              <TableRow key={`${ev.id}-${i}`}>
                <TableCell>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={getThumb(ev) as string} alt="" className="h-14 w-14 rounded object-cover" />
                </TableCell>
                <TableCell className="align-top">
                  <div className="font-semibold">{ev.artist}</div>
                  <div className="text-xs text-gray-500">{ev.category || ""}</div>
                  <div className="text-[11px] text-gray-500">{ev.date_range || ""}</div>
                  {/* Badges flags */}
                  <div className="mt-1 flex flex-wrap gap-1">
                    {ev?.flags?.eTicket && <Chip tone="blue">eTicket</Chip>}
                    {ev?.flags?.collector && <Chip tone="violet">Collector</Chip>}
                    {ev?.flags?.seatmap && <Chip tone="green">Seatmap</Chip>}
                    {ev?.flags?.resale && <Chip tone="rose">Revente</Chip>}
                  </div>
                </TableCell>
                <TableCell className="align-top">
                  <div className="font-medium">{ev.city || "—"}</div>
                  <div className="text-xs text-gray-500">{ev.venue || "—"}</div>
                </TableCell>
                <TableCell className="whitespace-nowrap align-top">{euroCents(ev.from_price)}</TableCell>
                <TableCell className="text-sm align-top">
                  <div className="flex items-center gap-2">
                    <Switch checked={ev.is_active} onCheckedChange={(v) => toggleActive(ev.id, !!v)} id={`act-${ev.id}-${i}`} />
                    <Label htmlFor={`act-${ev.id}-${i}`} className="cursor-pointer">
                      Actif
                    </Label>
                  </div>
                  {ev.is_on_sale_soon && (
                    <div className="text-[11px] text-blue-600 mt-1">
                      <Chip tone="amber">En vente bientôt</Chip>
                    </div>
                  )}
                  {typeof ev.scarcity === "number" && ev.scarcity > 0 && (
                    <div className="text-[11px] text-amber-600 mt-1">Rareté&nbsp;: {ev.scarcity}</div>
                  )}
                </TableCell>
                <TableCell className="text-right align-top">
                  <div className="flex items-center justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={() => setEditing(ev)}>
                      Modifier
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => {
                        if (!ev.id) {
                          // @ts-ignore
                          addToast({
                            title: "Impossible d’ouvrir la suppression",
                            description: "ID manquant sur la ligne.",
                            variant: "destructive",
                          });
                          return;
                        }
                        setDeleting(ev);
                      }}
                    >
                      Supprimer
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ====== Mobile (Cards) ====== */}
      <div className="md:hidden space-y-3">
        {pageSlice.length === 0 && (
          <div className="rounded-md border bg-white p-4 text-center text-sm opacity-70">
            {loading ? "Chargement…" : "Aucun résultat"}
          </div>
        )}
        {pageSlice.map((ev, i) => (
          <div key={`${ev.id}-m-${i}`} className="rounded-md border bg-white p-3 shadow-sm">
            <div className="flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={getThumb(ev) as string} alt="" className="h-16 w-16 shrink-0 rounded object-cover" />
              <div className="min-w-0">
                <div className="font-semibold truncate">{ev.artist}</div>
                <div className="text-xs text-gray-500 truncate">{ev.category || ""}</div>
                <div className="text-[11px] text-gray-500 truncate">{ev.date_range || ""}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {ev?.flags?.eTicket && <Chip tone="blue">eTicket</Chip>}
                  {ev?.flags?.collector && <Chip tone="violet">Collector</Chip>}
                  {ev?.flags?.seatmap && <Chip tone="green">Seatmap</Chip>}
                  {ev?.flags?.resale && <Chip tone="rose">Revente</Chip>}
                </div>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between">
              <div className="text-sm">
                <div className="font-medium">{ev.city || "—"}</div>
                <div className="text-xs text-gray-500">{ev.venue || "—"}</div>
              </div>
              <div className="text-right text-sm font-semibold">{euroCents(ev.from_price)}</div>
            </div>

            <div className="mt-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={ev.is_active} onCheckedChange={(v) => toggleActive(ev.id, !!v)} id={`m-act-${ev.id}-${i}`} />
                <span>Actif</span>
              </label>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setEditing(ev)}>
                  Modifier
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setDeleting(ev)}>
                  Supprimer
                </Button>
              </div>
            </div>

            <div className="mt-1 flex items-center gap-2">
              {ev.is_on_sale_soon && <Chip tone="amber">En vente bientôt</Chip>}
              {typeof ev.scarcity === "number" && ev.scarcity > 0 && <Chip tone="amber">Rareté&nbsp;{ev.scarcity}</Chip>}
            </div>
          </div>
        ))}
      </div>

      {/* ====== Pagination controls (desktop + mobile) ====== */}
      {filtered.length > 0 && (
        <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
          <div className="inline-flex rounded-md shadow-sm overflow-hidden">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="border border-[--border] bg-white px-3 py-2 text-sm text-[--primary] disabled:text-[--muted]"
              disabled={page === 1}
              aria-label="Page précédente"
            >
              <ChevronLeft className="inline h-4 w-4" />
            </button>
            {windowed.map((p, i) =>
              p === "…" ? (
                <span key={`dots-${i}`} className="border-y border-[--border] bg-white px-3 py-2 text-sm text-[--muted]">
                  …
                </span>
              ) : (
                <button
                  key={p as number}
                  onClick={() => setPage(p as number)}
                  className={`border-y border-[--border] bg-white px-3 py-2 text-sm ${p === page ? "font-medium text-[--primary]" : "text-[--muted] hover:text-[--primary]"}`}
                  aria-current={p === page ? "page" : undefined}
                >
                  {p}
                </button>
              )
            )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="border border-[--border] bg-white px-3 py-2 text-sm text-[--primary] disabled:text-[--muted]"
              disabled={page === totalPages}
              aria-label="Page suivante"
            >
              <ChevronRight className="inline h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              Page {page}/{totalPages} — {pageSlice.length} affichés sur {filtered.length}
            </span>
            <div className="sm:hidden">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="ml-2 rounded-md border px-2 py-1 text-sm"
                title="Nombre d'éléments par page"
                aria-label="Nombre d'éléments par page"
              >
                {[10, 20, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}/page
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Modales */}
      {editing && (
        <EditEventModal
          open={!!editing}
          onOpenChange={(o) => !o && setEditing(null)}
          event={editing}
          onSaved={(updated) => {
            setItems((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
          }}
        />
      )}

      <ConfirmDeleteEventModal
        key={deleting?.id ?? "none"}
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        event={deleting}
        onDeleted={(id) => setItems((prev) => prev.filter((x) => x.id !== id))}
      />
    </div>
  );
}
