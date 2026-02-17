"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  UploadCloud, Trash2, CheckCircle2, Plus,
  CalendarDays, MapPin, Building2, Tag, Sparkles, Info, Settings
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { gsap } from "gsap";

// ---------- Types ----------
type SessDraft = {
  startsAt?: string;
  startsAtLabel?: string;
  seatmapUrl?: string;
  categories?: { id: string; name: string; price: number }[];
  scarcity?: string;
  artistImageFile?: File | null;
  artistImagePreview?: string;
};

type FlagState = {
  eTicket?: boolean;
  collector?: boolean;
  resale?: boolean;
  seatmap?: boolean;
  sport?: "BASKETBALL" | "FOOTBALL";
  league?: string;
  leagueId?: string;
  homeTeam?: string;
  awayTeam?: string;
  apiEventId?: string;
};

type SportsMatch = {
  idEvent: string;
  apiEventId?: string;
  strEvent: string;
  dateEvent?: string;
  strTime?: string;
  strVenue?: string;
  strHomeTeam?: string;
  strAwayTeam?: string;
  image?: string | null;
  strCity?: string;
};

// ---------- Utils ----------
const EURO = (v: number) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(v);

const slugify = (s: string) =>
  (s || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// Ligues supportées
const LEAGUES_BY_SPORT = {
  BASKETBALL: [{ id: "4387", label: "NBA" }],
  FOOTBALL: [
    { id: "4328", label: "Premier League" },
    { id: "4334", label: "Ligue 1" },
    { id: "4335", label: "La Liga" },
    { id: "4332", label: "Serie A" },
    { id: "4331", label: "Bundesliga" },
  ],
};

// Logos fallback
const LEAGUE_LOGOS_BY_ID: Record<string, string> = {
  "4387": "https://upload.wikimedia.org/wikipedia/en/0/03/National_Basketball_Association_logo.svg",
  "4328": "https://upload.wikimedia.org/wikipedia/en/f/f2/Premier_League_Logo.svg",
  "4334": "https://upload.wikimedia.org/wikipedia/fr/thumb/7/7b/Logo_Ligue_1_McDonald%27s_2024.svg/langfr-330px-Logo_Ligue_1_McDonald%27s_2024.svg.png",
  "4335": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/LaLiga_EA_Sports_2023_Vertical_Logo.svg/langfr-330px-LaLiga_EA_Sports_2023_Vertical_Logo.svg.png",
  "4331": "https://upload.wikimedia.org/wikipedia/fr/thumb/6/65/Logo_Bundesliga_2024.svg/langfr-330px-Logo_Bundesliga_2024.svg.png",
  "4332": "https://upload.wikimedia.org/wikipedia/fr/thumb/e/e1/Logo_Serie_A_Enilive_2024.svg/langfr-330px-Logo_Serie_A_Enilive_2024.svg.png",
};

// ---------- Sous-composants ----------
const Section = ({ icon, title, desc, right }: any) => (
  <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex items-center gap-2">
      {icon}
      <div className="text-lg font-semibold">{title}</div>
    </div>
    {right}
    {desc && <p className="text-sm text-gray-500">{desc}</p>}
  </div>
);

const Helper = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-1 text-[12px] text-gray-500">{children}</p>
);

const ChipCheck = ({ label, checked, onChange }: any) => (
  <label
    className={`cursor-pointer select-none rounded-full border px-3 py-1.5 text-sm transition ${checked
      ? "border-[#1261E1] bg-[#EAF3FF] text-[#0E51BD]"
      : "border-[#E5E7EB] hover:bg-gray-50"
      }`}
  >
    <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);
export default function EventUploadForm() {
  const [mode, setMode] = useState<"CONCERT" | "SPORT" | "FESTIVAL">("CONCERT");
  const [shops, setShops] = useState<{ id: string; name: string }[]>([]);
  const [shopId, setShopId] = useState("");

  // Données communes
  const [artist, setArtist] = useState("");
  const [slug, setSlug] = useState("");
  const [city, setCity] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("CONCERT - POP");
  const [dateRange, setDateRange] = useState("");
  const [fromPriceEuro, setFromPriceEuro] = useState("");
  const [scarcity, setScarcity] = useState("");
  const [isOnSaleSoon, setIsOnSaleSoon] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [flags, setFlags] = useState<FlagState>({ eTicket: true, collector: false, seatmap: false, resale: false });

  // Images
  const [images, setImages] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [sessions, setSessions] = useState<SessDraft[]>([]);
  const [loading, setLoading] = useState(false);
  const [ok, setOk] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Sports ---
  const [sport, setSport] = useState<"BASKETBALL" | "FOOTBALL">("BASKETBALL");
  const [leagueId, setLeagueId] = useState("4387");
  const [leagueLabel, setLeagueLabel] = useState("NBA");
  const [matches, setMatches] = useState<SportsMatch[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);

  // -------- Hooks utilitaires --------
  useEffect(() => { fetch("/api/shops").then(r => r.json()).then(setShops); }, []);
  useEffect(() => { if (!slug && artist && city) setSlug(slugify(`${artist}-${city}`)); }, [artist, city]);

  const dropRef = useRef<HTMLDivElement>(null);

  const onFiles = (files: File[]) => {
    const imgs = files.filter(f => f.type.startsWith("image/"));
    setImages(imgs);
    setPreviews(imgs.map(f => URL.createObjectURL(f)));
  };
  const removeImg = (i: number) => {
    const next = [...images]; next.splice(i, 1);
    setImages(next); setPreviews(next.map(f => URL.createObjectURL(f)));
  };

  const addSession = () => setSessions(arr => [...arr, { categories: [] }]);
  const removeSession = (i: number) => setSessions(arr => arr.filter((_, ix) => ix !== i));
  const updateSession = (i: number, patch: Partial<SessDraft>) =>
    setSessions(arr => arr.map((s, ix) => (ix === i ? { ...s, ...patch } : s)));

  const addCat = (i: number) =>
    setSessions(arr => arr.map((s, ix) => (ix === i ? { ...s, categories: [...(s.categories || []), { id: "", name: "", price: 0 }] } : s)));

  const updCat = (i: number, j: number, patch: Partial<{ id: string; name: string; price: number }>) =>
    setSessions(arr => arr.map((s, ix) => ix !== i ? s : { ...s, categories: (s.categories || []).map((c, k) => k === j ? { ...c, ...patch } : c) }));

  const rmCat = (i: number, j: number) =>
    setSessions(arr => arr.map((s, ix) => ix !== i ? s : { ...s, categories: (s.categories || []).filter((_, k) => k !== j) }));

  const resetFormSoft = () => {
    setArtist(""); setSlug(""); setCity(""); setVenue(""); setCategory("CONCERT - POP");
    setDateRange(""); setFromPriceEuro(""); setScarcity(""); setImages([]); setPreviews([]);
    setSessions([]); setIsOnSaleSoon(false); setIsActive(true);
  };
  // --- Soumission
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!shopId || !slug || !venue || !fromPriceEuro)
      return setError("Champs obligatoires manquants.");

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("shop_id", shopId);
      fd.append("artist", artist);
      fd.append("slug", slug);
      fd.append("city", city);
      fd.append("venue", venue);
      fd.append("category", category);
      fd.append("date_range", dateRange);
      fd.append("from_price", fromPriceEuro);
      fd.append("scarcity", scarcity);
      fd.append("is_on_sale_soon", String(isOnSaleSoon));
      fd.append("is_active", String(isActive));
      fd.append("flags", JSON.stringify(flags));
      fd.append("type", mode.toLowerCase());

      // ✅ Image principale pour les sports (API)
      if (mode === "SPORT" && previews[0]?.startsWith("http")) {
        fd.append("image_url_api", previews[0]);
      }

      // ✅ Images générales de l'événement (festival / concert / sport)
      images.forEach((f) => fd.append("images", f));

      // ✅ Sessions (concerts et sports uniquement)
      if (sessions.length && mode !== "FESTIVAL") {
        fd.append("sessions_json", JSON.stringify(sessions));
      }

      // ✅ Mode FESTIVAL → envoi des artistes et de leurs images
      if (mode === "FESTIVAL") {
        // Transformer les artistes (sessions) en payload exploitable
        const artistsPayload = sessions.map((s) => ({
          name: s.startsAtLabel || "",
          starts_at: s.startsAt || null,
          tickets: s.categories || [],
        }));

        // Envoi du JSON des artistes
        fd.append("artists_json", JSON.stringify(artistsPayload));

        // Envoi de chaque image d’artiste
        sessions.forEach((s, i) => {
          if (s.artistImageFile) {
            fd.append(`artist_image_${i}`, s.artistImageFile);
          }
        });
      }

      // ✅ Envoi au backend
      const res = await fetch("/api/dashboard/upload-event", {
        method: "POST",
        body: fd,
      });

      const json = await res.json();
      if (!json.success) throw new Error(json.error);

      setOk(true);
      resetFormSoft();
    } catch (e: any) {
      setError(e?.message || "Erreur inattendue");
    } finally {
      setLoading(false);
    }
  };


  // --- Chargement des matchs à venir selon le sport et la ligue sélectionnés ---
  const loadUpcomingLeague = async () => {
    try {
      setLoadingMatches(true);
      setMatches([]);

      const apiKey = process.env.NEXT_PUBLIC_THESPORTSDB_API_KEY;
      if (!apiKey) {
        console.error("⚠️ Clé API SportsDB manquante dans .env.local !");
        setError("Clé API manquante (NEXT_PUBLIC_THESPORTSDB_API_KEY)");
        return;
      }

      // URL dynamique avec la clé et l’ID de ligue sélectionnée
      const url = `https://www.thesportsdb.com/api/v1/json/${apiKey}/eventsnextleague.php?id=${leagueId}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Erreur HTTP ${res.status}`);

      const data = await res.json();
      const events = data?.events || [];

      // On mappe les infos clés
      const mapped = events.map((ev: any) => ({
        idEvent: ev.idEvent,
        apiEventId: ev.idEvent,
        strEvent: ev.strEvent,
        dateEvent: ev.dateEvent,
        strTime: ev.strTime,
        strVenue: ev.strVenue,
        strHomeTeam: ev.strHomeTeam,
        strAwayTeam: ev.strAwayTeam,
        strCity: ev.strCity || ev.strCountry || "",
        image: ev.strThumb || ev.strPoster || LEAGUE_LOGOS_BY_ID[leagueId],
      }));

      setMatches(mapped);
    } catch (err) {
      console.error("Erreur chargement matchs:", err);
      setError("Impossible de charger les matchs pour cette ligue.");
    } finally {
      setLoadingMatches(false);
    }
  };

  // --- Appliquer un match sélectionné dans le formulaire ---
  const applyMatchToForm = (m: SportsMatch) => {
    setArtist(m.strEvent || "");
    setSlug(slugify(m.strEvent || ""));
    setCity(m.strCity || "");
    setVenue(m.strVenue || "");
    setFromPriceEuro("50"); // par défaut ou calculé

    // 🟢 Met à jour les flags spécifiques sport
    setFlags((f) => ({
      ...f,
      sport: sport,
      league: leagueLabel,
      apiEventId: m.idEvent
    }));

    // 🟢 Mise à jour des visuels
    if (m.image) {
      setPreviews([m.image]);
      // on vide images, car c’est une image distante (URL)
      setImages([]);
    }
  };



  // --- Rendu
  return (
    <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6">
      <form onSubmit={submit} className="xl:col-span-8 bg-white rounded-2xl border shadow-sm p-6 relative">
        <Section icon={<Sparkles className="w-5 h-5 text-[#1261E1]" />} title="Créer un événement" />
        {/* Sélecteur de mode */}
        <div className="flex gap-2 mb-4">
          {["CONCERT", "SPORT", "FESTIVAL"].map(m => (
            <Button key={m} type="button" onClick={() => setMode(m as any)}
              className={`rounded-full ${mode === m ? "bg-[#1261E1] text-white" : "bg-white text-[#1261E1]"}`}>
              {m}
            </Button>
          ))}
        </div>

        {/* Rendu conditionnel */}
        {mode === "CONCERT" && <div><>
          <div>
            {/* Shop / état */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
              <div>
                <Label htmlFor="shop-select">Boutique *</Label>
                <select
                  id="shop-select"
                  className="w-full rounded-xl border border-[#cfe1ff] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1261E1] bg-white"
                  value={shopId}
                  onChange={(e) => setShopId(e.target.value)}
                  required
                >
                  <option value="">Sélectionnez...</option>
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <Helper>Choisis la boutique qui portera l’événement.</Helper>
              </div>
              <div className="flex items-end gap-3 md:gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="accent-[#1261E1]"
                  />
                  <span>Actif</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={isOnSaleSoon}
                    onChange={(e) => setIsOnSaleSoon(e.target.checked)}
                    className="accent-[#1261E1]"
                  />
                  <span>En vente bientôt</span>
                </label>
              </div>
            </div>

            {/* Infos principales */}
            <Section icon={<Tag className="w-4 h-4 text-[#1261E1]" />} title="Informations principales" className="mt-5" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Artiste *</Label>
                <Input value={artist} onChange={(e) => setArtist(e.target.value)} required className="rounded-xl" />
                <Helper>Nom d’affiche tel qu’il doit apparaître.</Helper>
              </div>
              <div>
                <Label>Slug *</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} required className="rounded-xl" />
                <Helper>Généré depuis “Artiste — Ville”, modifiable.</Helper>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <Label className="flex items-center gap-2"><MapPin className="w-4 h-4" />Ville *</Label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} required className="rounded-xl" />
              </div>
              <div>
                <Label className="flex items-center gap-2"><Building2 className="w-4 h-4" />Lieu *</Label>
                <Input value={venue} onChange={(e) => setVenue(e.target.value)} required className="rounded-xl" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <Label>Catégorie</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="CONCERT - POP"
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label className="flex items-center gap-2"><CalendarDays className="w-4 h-4" />Période (affichage)</Label>
                <Input
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  placeholder="Du 15 sept 2025 au 22 nov 2025"
                  className="rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <Label>Prix dès (€) *</Label>
                <Input
                  type="number"
                  inputMode="decimal"
                  value={fromPriceEuro}
                  onChange={(e) => setFromPriceEuro(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>
              <div>
                <Label>Rareté (ex: 15)</Label>
                <Input
                  type="number"
                  value={scarcity}
                  onChange={(e) => setScarcity(e.target.value)}
                  className="rounded-xl"
                />
              </div>
            </div>

            {/* Flags */}
            <div className="flex items-end gap-2 flex-wrap mt-3">
              <ChipCheck label="eTicket" checked={!!flags.eTicket} onChange={(v: any) => setFlags((f) => ({ ...f, eTicket: v }))} />
              <ChipCheck label="Collector" checked={!!flags.collector} onChange={(v: any) => setFlags((f) => ({ ...f, collector: v }))} />
              <ChipCheck label="Seatmap" checked={!!flags.seatmap} onChange={(v: any) => setFlags((f) => ({ ...f, seatmap: v }))} />
              <ChipCheck label="Revente" checked={!!flags.resale} onChange={(v: any) => setFlags((f) => ({ ...f, resale: v }))} />
            </div>

            {/* Images */}
            <Section
              className="mt-6"
              icon={<UploadCloud className="w-4 h-4 text-[#1261E1]" />}
              title="Images"
              desc={previews.length ? `${previews.length} image(s) sélectionnée(s)` : "Glisse-dépose des images ci-dessous."}
            />
            <div
              ref={dropRef}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onFiles(Array.from(e.dataTransfer.files)); }}
              className="mt-2 border-2 border-dashed border-[#E5E7EB] rounded-2xl p-6 text-center bg-gradient-to-br from-white to-[#f8fbff]"
            >
              <UploadCloud className="mx-auto mb-2 text-[#1261E1]" />
              <p className="text-sm text-gray-700 font-medium">Glissez-déposez des images ici ou cliquez</p>
              <Input type="file" multiple accept="image/*" className="mt-3 rounded-xl"
                onChange={(e) => onFiles(Array.from(e.target.files || []))} />
              {previews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-3">
                  {previews.map((src, i) => (
                    <div key={i} className="relative group rounded-xl overflow-hidden border bg-white">
                      <img src={src} className="w-full aspect-[4/3] object-cover" alt="" />
                      <button
                        type="button"
                        onClick={() => removeImg(i)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white opacity-0 group-hover:opacity-100 transition"
                        title="Retirer"
                        aria-label="Retirer l’image"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sessions (optionnel) */}
            <Section
              className="mt-6"
              icon={<CalendarDays className="w-4 h-4 text-[#1261E1]" />}
              title="Premières séances (optionnel)"
              right={
                <Button type="button" onClick={addSession} className="h-8 rounded-full bg-[#1261E1] hover:bg-[#0E51BD] text-white">
                  <Plus className="w-4 h-4 mr-1" /> Ajouter
                </Button>
              }
            />
            <div className="mt-3 space-y-3">
              {sessions.map((s, i) => (
                <div key={i} className="border rounded-2xl p-3 bg-white/60">
                  <div className="mb-2 text-sm font-medium text-gray-700">Séance #{i + 1}</div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label>Datetime</Label>
                      <Input type="datetime-local" value={s.startsAt || ""} onChange={(e) => updateSession(i, { startsAt: e.target.value })} className="rounded-xl" />
                    </div>
                    <div>
                      <Label>Label horaire (affiché)</Label>
                      <Input value={s.startsAtLabel || ""} onChange={(e) => updateSession(i, { startsAtLabel: e.target.value })} placeholder="Jeu 25 Sept • 20:00" className="rounded-xl" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                    <div>
                      <Label>Seatmap URL</Label>
                      <Input value={s.seatmapUrl || ""} onChange={(e) => updateSession(i, { seatmapUrl: e.target.value })} placeholder="/seatmaps/accor-arena.jpeg" className="rounded-xl" />
                    </div>
                    <div className="flex items-end">
                      <Button type="button" variant="destructive" onClick={() => removeSession(i)} className="h-9 ml-auto rounded-full">
                        Supprimer
                      </Button>
                    </div>
                  </div>

                  {/* Catégories de prix */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between">
                      <Label>Catégories de prix</Label>
                      <Button type="button" onClick={() => addCat(i)} className="h-8 rounded-full bg-[#1261E1] hover:bg-[#0E51BD] text-white">
                        <Plus className="w-4 h-4 mr-1" /> Ajouter
                      </Button>
                    </div>
                    <div className="mt-2 space-y-2">
                      {(s.categories || []).map((c, j) => (
                        <div key={j} className="grid grid-cols-12 gap-2">
                          <div className="col-span-12 sm:col-span-3">
                            <Input placeholder="id (ex: cat1)" value={c.id} onChange={(e) => updCat(i, j, { id: e.target.value })} className="rounded-xl" />
                          </div>
                          <div className="col-span-12 sm:col-span-6">
                            <Input placeholder="Nom (Carré Or / FOSSE…)" value={c.name} onChange={(e) => updCat(i, j, { name: e.target.value })} className="rounded-xl" />
                          </div>
                          <div className="col-span-8 sm:col-span-2">
                            <Input type="number" placeholder="Prix €" value={c.price || 0} onChange={(e) => updCat(i, j, { price: parseFloat(e.target.value || "0") })} className="rounded-xl" />
                          </div>
                          <div className="col-span-4 sm:col-span-1 flex items-center justify-end">
                            <button type="button" onClick={() => rmCat(i, j)} className="px-2 py-1 rounded-lg border text-red-600 hover:bg-red-50" aria-label="Supprimer la catégorie">
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-2">Les prix saisis en € sont convertis en centimes côté API.</p>
                  </div>
                </div>
              ))}
              {sessions.length === 0 && <div className="text-sm text-gray-500">Aucune séance pour l’instant.</div>}
            </div>
          </div>

        </>
        </div>}
        {mode === "SPORT" && <div><>
          <div>
            {/* Shop / état */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
              <div>
                <Label>Boutique *</Label>
                <select
                  className="w-full rounded-xl border border-[#cfe1ff] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1261E1] bg-white"
                  value={shopId}
                  onChange={(e) => setShopId(e.target.value)}
                  required
                >
                  <option value="">Sélectionnez...</option>
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                <Helper>Choisis la boutique qui portera l’événement.</Helper>
              </div>
              <div className="flex items-end gap-3 md:gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="accent-[#1261E1]" />
                  <span>Actif</span>
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={isOnSaleSoon} onChange={(e) => setIsOnSaleSoon(e.target.checked)} className="accent-[#1261E1]" />
                  <span>En vente bientôt</span>
                </label>
              </div>
            </div>

            {/* Bandeau info */}
            <Section
              className="mt-2"
              icon={<Info className="w-4 h-4 text-[#1261E1]" />}
              title="Événement sportif"
              desc="Choisis un sport et une ligue, charge les matchs à venir, puis sélectionne un match pour pré-remplir le formulaire."
            />

            {/* Choix sport/ligue */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
              <div>
                <Label>Sport</Label>
                <select
                  className="w-full rounded-xl border border-[#cfe1ff] px-3 py-2 bg-white"
                  value={sport}
                  onChange={(e) => {
                    const next = e.target.value as "BASKETBALL" | "FOOTBALL";
                    setSport(next);
                    const first = LEAGUES_BY_SPORT[next][0];
                    setLeagueId(first.id);
                    setLeagueLabel(first.label);
                    setMatches([]);
                    setSelectedMatchId(null);
                  }}
                >
                  <option value="BASKETBALL">Basketball</option>
                  <option value="FOOTBALL">Football</option>
                </select>
              </div>
              <div>
                <Label>Ligue</Label>
                <select
                  className="w-full rounded-xl border border-[#cfe1ff] px-3 py-2 bg-white"
                  value={leagueId}
                  onChange={(e) => {
                    setLeagueId(e.target.value);
                    const found = LEAGUES_BY_SPORT[sport].find((l) => l.id === e.target.value);
                    setLeagueLabel(found?.label || "");
                    setMatches([]);
                    setSelectedMatchId(null);
                  }}
                >
                  {LEAGUES_BY_SPORT[sport].map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button type="button" onClick={loadUpcomingLeague} className="h-10 rounded-xl bg-[#1261E1] hover:bg-[#0E51BD] text-white w-full">
                  Charger les matchs à venir
                </Button>
              </div>
            </div>

            {loadingMatches && <div className="mt-3 text-sm text-gray-600">Chargement des matchs à venir…</div>}

            {/* Liste des matchs */}
            {matches.length > 0 && (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {matches.map((m) => (
                  <article
                    key={m.idEvent}
                    className={`rounded-xl border bg-white overflow-hidden ${selectedMatchId === m.idEvent ? "ring-2 ring-[#1261E1]" : ""}`}
                  >
                    <div className="aspect-[16/9] w-full bg-gray-100">
                      {m.image ? <img src={m.image} alt={m.strEvent} className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="p-3">
                      <div className="text-xs text-gray-600">{m.dateEvent || ""} {m.strTime ? `• ${m.strTime}` : ""}</div>
                      <div className="mt-0.5 font-semibold text-[#0A0A0A] text-sm">{m.strEvent}</div>
                      {m.strVenue && <div className="text-xs text-gray-600">{m.strVenue}</div>}

                      <div className="mt-2 flex gap-2">
                        <Button
                          type="button"
                          variant={selectedMatchId === m.idEvent ? "secondary" : "default"}
                          className={`h-8 rounded-full ${selectedMatchId === m.idEvent ? "" : "bg-[#1261E1] hover:bg-[#0E51BD] text-white"}`}
                          onClick={() => setSelectedMatchId(m.idEvent)}
                        >
                          {selectedMatchId === m.idEvent ? "Sélectionné" : "Sélectionner"}
                        </Button>
                        <Button type="button" variant="outline" className="h-8 rounded-full" onClick={() => applyMatchToForm(m)}>
                          Pré-remplir
                        </Button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Champs communs sport */}
            <Section icon={<Tag className="w-4 h-4 text-[#1261E1]" />} title="Informations principales" className="mt-6" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>Slug *</Label>
                <Input value={slug} onChange={(e) => setSlug(e.target.value)} required className="rounded-xl" placeholder="lakers-vs-celtics-los-angeles" />
                <Helper>Généré automatiquement après pré-remplissage, modifiable.</Helper>
              </div>
              <div>
                <Label className="flex items-center gap-2"><Building2 className="w-4 h-4" />Lieu *</Label>
                <Input value={venue} onChange={(e) => setVenue(e.target.value)} required className="rounded-xl" placeholder="Crypto.com Arena" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <Label className="flex items-center gap-2"><MapPin className="w-4 h-4" />Ville</Label>
                <Input value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl" placeholder="Los Angeles" />
                <Helper>(facultatif si non fourni par l’API)</Helper>
              </div>
              <div>
                <Label>Catégorie</Label>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl" placeholder={`SPORT - ${leagueLabel}`} />
                <Helper>Ex : SPORT - NBA</Helper>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div>
                <Label className="flex items-center gap-2"><CalendarDays className="w-4 h-4" />Date (affichage)</Label>
                <Input value={dateRange} onChange={(e) => setDateRange(e.target.value)} placeholder="2025-03-05" className="rounded-xl" />
              </div>
              <div>
                <Label>Prix dès (€) *</Label>
                <Input type="number" inputMode="decimal" value={fromPriceEuro} onChange={(e) => setFromPriceEuro(e.target.value)} required className="rounded-xl" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
              <div>
                <Label>Rareté (ex: 15)</Label>
                <Input type="number" value={scarcity} onChange={(e) => setScarcity(e.target.value)} className="rounded-xl" />
              </div>
              <div className="md:col-span-2 flex items-end gap-2 flex-wrap">
                <ChipCheck label="eTicket" checked={!!flags.eTicket} onChange={(v: any) => setFlags((f) => ({ ...f, eTicket: v }))} />
                <ChipCheck label="Collector" checked={!!flags.collector} onChange={(v: any) => setFlags((f) => ({ ...f, collector: v }))} />
                <ChipCheck label="Seatmap" checked={!!flags.seatmap} onChange={(v: any) => setFlags((f) => ({ ...f, seatmap: v }))} />
                <ChipCheck label="Revente" checked={!!flags.resale} onChange={(v: any) => setFlags((f) => ({ ...f, resale: v }))} />
              </div>
            </div>

            {/* Images */}
            <Section
              className="mt-6"
              icon={<UploadCloud className="w-4 h-4 text-[#1261E1]" />}
              title="Images"
              desc={previews.length ? `${previews.length} image(s) sélectionnée(s)` : "Glisse-dépose des images ci-dessous (ou utilise la vignette du match via Pré-remplir)."}
            />
            <div
              ref={dropRef}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onFiles(Array.from(e.dataTransfer.files)); }}
              className="mt-2 border-2 border-dashed border-[#E5E7EB] rounded-2xl p-6 text-center bg-gradient-to-br from-white to-[#f8fbff]"
            >
              <UploadCloud className="mx-auto mb-2 text-[#1261E1]" />
              <p className="text-sm text-gray-700 font-medium">Glissez-déposez des images ici ou cliquez</p>
              <Input type="file" multiple accept="image/*" className="mt-3 rounded-xl" onChange={(e) => onFiles(Array.from(e.target.files || []))} />
              {previews.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-3">
                  {previews.map((src, i) => (
                    <div key={i} className="relative group rounded-xl overflow-hidden border bg-white">
                      <img src={src} className="w-full aspect-[4/3] object-cover" alt="" />
                      <button type="button" onClick={() => removeImg(i)} className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white opacity-0 group-hover:opacity-100 transition" title="Retirer" aria-label="Retirer l’image">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Sessions & catégories (tribunes) */}
            <Section
              className="mt-6"
              icon={<CalendarDays className="w-4 h-4 text-[#1261E1]" />}
              title="Séances & catégories (tribunes)"
              right={
                <Button type="button" onClick={addSession} className="h-8 rounded-full bg-[#1261E1] hover:bg-[#0E51BD] text-white">
                  <Plus className="w-4 h-4 mr-1" /> Ajouter une séance
                </Button>
              }
            />
            <div className="mt-3 space-y-3">
              {sessions.map((s, i) => (
                <div key={i} className="border rounded-2xl p-3 bg-white/60">
                  <div className="mb-2 text-sm font-medium text-gray-700">Séance #{i + 1}</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label>Datetime</Label>
                      <Input type="datetime-local" value={s.startsAt || ""} onChange={(e) => updateSession(i, { startsAt: e.target.value })} className="rounded-xl" />
                    </div>
                    <div>
                      <Label>Label horaire (affiché)</Label>
                      <Input value={s.startsAtLabel || ""} onChange={(e) => updateSession(i, { startsAtLabel: e.target.value })} placeholder="Jeu 25 Sept • 20:00" className="rounded-xl" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                    <div>
                      <Label>Seatmap URL</Label>
                      <Input value={s.seatmapUrl || ""} onChange={(e) => updateSession(i, { seatmapUrl: e.target.value })} placeholder="/seatmaps/arena.jpeg" className="rounded-xl" />
                    </div>
                    <div className="flex items-end">
                      <Button type="button" variant="destructive" onClick={() => removeSession(i)} className="h-9 ml-auto rounded-full">
                        Supprimer
                      </Button>
                    </div>
                  </div>

                  {/* Catégories / tribunes */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between">
                      <Label>Catégories / Tribunes</Label>
                      <Button type="button" onClick={() => addCat(i)} className="h-8 rounded-full bg-[#1261E1] hover:bg-[#0E51BD] text-white">
                        <Plus className="w-4 h-4 mr-1" /> Ajouter
                      </Button>
                    </div>
                    <div className="mt-2 space-y-2">
                      {(s.categories || []).map((c, j) => (
                        <div key={j} className="grid grid-cols-12 gap-2">
                          <div className="col-span-12 sm:col-span-3">
                            <Input placeholder="id (ex: tribuneA)" value={c.id} onChange={(e) => updCat(i, j, { id: e.target.value })} className="rounded-xl" />
                          </div>
                          <div className="col-span-12 sm:col-span-6">
                            <Input placeholder="Nom (Tribune Est, Loge VIP…)" value={c.name} onChange={(e) => updCat(i, j, { name: e.target.value })} className="rounded-xl" />
                          </div>
                          <div className="col-span-8 sm:col-span-2">
                            <Input type="number" placeholder="Prix €" value={c.price || 0} onChange={(e) => updCat(i, j, { price: parseFloat(e.target.value || "0") })} className="rounded-xl" />
                          </div>
                          <div className="col-span-4 sm:col-span-1 flex items-center justify-end">
                            <button type="button" onClick={() => rmCat(i, j)} className="px-2 py-1 rounded-lg border text-red-600 hover:bg-red-50" aria-label="Supprimer la catégorie">
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-gray-500 mt-2">Les prix saisis en € sont convertis en centimes côté API.</p>
                  </div>
                </div>
              ))}
              {sessions.length === 0 && <div className="text-sm text-gray-500">Aucune séance pour l’instant.</div>}
            </div>
          </div>

        </>
        </div>}
        {mode === "FESTIVAL" && (
          <div>
            <>
              <div>
                <Section
                  icon={<Sparkles className="w-4 h-4 text-[#1261E1]" />}
                  title="Créer un festival"
                  desc="Ajoute les informations générales, les artistes et leurs billets pour ce festival."
                />

                {/* Boutique + état */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                  <div>
                    <Label>Boutique *</Label>
                    <select
                      className="w-full rounded-xl border border-[#cfe1ff] px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#1261E1] bg-white"
                      value={shopId}
                      onChange={(e) => setShopId(e.target.value)}
                      required
                    >
                      <option value="">Sélectionnez...</option>
                      {shops.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end gap-3 md:gap-4">
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={(e) => setIsActive(e.target.checked)}
                        className="accent-[#1261E1]"
                      />
                      <span>Actif</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={isOnSaleSoon}
                        onChange={(e) => setIsOnSaleSoon(e.target.checked)}
                        className="accent-[#1261E1]"
                      />
                      <span>En vente bientôt</span>
                    </label>
                  </div>
                </div>

                {/* Infos principales */}
                <Section
                  icon={<Tag className="w-4 h-4 text-[#1261E1]" />}
                  title="Informations du festival"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Nom du festival *</Label>
                    <Input
                      value={artist}
                      onChange={(e) => setArtist(e.target.value)}
                      placeholder="Nom du festival"
                      className="rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <Label>Slug *</Label>
                    <Input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      className="rounded-xl"
                      placeholder="nom-festival-ville"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  <div>
                    <Label>Catégorie</Label>
                    <Input
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="FESTIVAL - POP"
                      className="rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="flex items-center gap-2">
                      <CalendarDays className="w-4 h-4" />
                      Période (affichage)
                    </Label>
                    <Input
                      value={dateRange}
                      onChange={(e) => setDateRange(e.target.value)}
                      placeholder="15-17 août 2025"
                      className="rounded-xl"
                    />
                  </div>
                </div>

                {/* ⚙️ Flags */}
                <Section
                  className="mt-6"
                  icon={<Settings className="w-4 h-4 text-[#1261E1]" />}
                  title="Options et Flags"
                  desc="Paramètres techniques ou de mise en avant"
                />
                <div className="flex items-end gap-2 flex-wrap mt-3">
                  <ChipCheck
                    label="eTicket"
                    checked={!!flags.eTicket}
                    onChange={(v: any) => setFlags((f) => ({ ...f, eTicket: v }))}
                  />
                  <ChipCheck
                    label="Collector"
                    checked={!!flags.collector}
                    onChange={(v: any) => setFlags((f) => ({ ...f, collector: v }))}
                  />
                  <ChipCheck
                    label="Seatmap"
                    checked={!!flags.seatmap}
                    onChange={(v: any) => setFlags((f) => ({ ...f, seatmap: v }))}
                  />
                  <ChipCheck
                    label="Revente"
                    checked={!!flags.resale}
                    onChange={(v: any) => setFlags((f) => ({ ...f, resale: v }))}
                  />
                </div>
                

                {/* Images principales */}
                <Section
                  className="mt-6"
                  icon={<UploadCloud className="w-4 h-4 text-[#1261E1]" />}
                  title="Images principales"
                  desc={
                    previews.length
                      ? `${previews.length} image(s) sélectionnée(s)`
                      : "Glisse-dépose des images ci-dessous."
                  }
                />
                <div
                  ref={dropRef}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    onFiles(Array.from(e.dataTransfer.files));
                  }}
                  className="mt-2 border-2 border-dashed border-[#E5E7EB] rounded-2xl p-6 text-center bg-gradient-to-br from-white to-[#f8fbff]"
                >
                  <UploadCloud className="mx-auto mb-2 text-[#1261E1]" />
                  <p className="text-sm text-gray-700 font-medium">
                    Glissez-déposez des images ici ou cliquez
                  </p>
                  <Input
                    type="file"
                    multiple
                    accept="image/*"
                    className="mt-3 rounded-xl"
                    onChange={(e) => onFiles(Array.from(e.target.files || []))}
                  />
                  {previews.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-3">
                      {previews.map((src, i) => (
                        <div
                          key={i}
                          className="relative group rounded-xl overflow-hidden border bg-white"
                        >
                          <img
                            src={src}
                            className="w-full aspect-[4/3] object-cover"
                            alt=""
                          />
                          <button
                            type="button"
                            onClick={() => removeImg(i)}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white opacity-0 group-hover:opacity-100 transition"
                            title="Retirer"
                            aria-label="Retirer l’image"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ville / Lieu / Prix */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  <div>
                    <Label>Ville *</Label>
                    <Input
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="rounded-xl"
                      required
                    />
                  </div>
                  <div>
                    <Label>Lieu *</Label>
                    <Input
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      className="rounded-xl"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                  <div>
                    <Label>Prix dès (€) *</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      value={fromPriceEuro}
                      onChange={(e) => setFromPriceEuro(e.target.value)}
                      required
                      className="rounded-xl"
                    />
                  </div>
                  <div>
                    <Label>Rareté (ex: 15)</Label>
                    <Input
                      type="number"
                      value={scarcity}
                      onChange={(e) => setScarcity(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                </div>

                {/* Artistes & Billets */}
                <Section
                  className="mt-6"
                  icon={<Building2 className="w-4 h-4 text-[#1261E1]" />}
                  title="Artistes & Billets"
                  desc="Ajoute les artistes participant au festival et leurs types de billets."
                  right={
                    <Button
                      type="button"
                      onClick={() =>
                        setSessions((arr) => [
                          ...arr,
                          { startsAtLabel: "", categories: [] },
                        ])
                      }
                      className="h-8 rounded-full bg-[#1261E1] text-white"
                    >
                      <Plus className="w-4 h-4 mr-1" /> Ajouter un artiste
                    </Button>
                  }
                />

                <div className="mt-3 space-y-3">
                  {sessions.map((s, i) => (
                    <div key={i} className="border rounded-2xl p-3 bg-white/70 relative">
                      {/* Supprimer artiste */}
                      <button
                        type="button"
                        onClick={() => removeSession(i)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-red-600 text-white hover:bg-red-700"
                        title="Supprimer cet artiste"
                      >
                        <Trash2 size={14} />
                      </button>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <Label>Artiste</Label>
                          <Input
                            value={s.startsAtLabel || ""}
                            onChange={(e) =>
                              updateSession(i, { startsAtLabel: e.target.value })
                            }
                            placeholder="Nom de l’artiste"
                            className="rounded-xl"
                          />
                        </div>
                        <div>
                          <Label>Date / Heure</Label>
                          <Input
                            type="datetime-local"
                            value={s.startsAt || ""}
                            onChange={(e) =>
                              updateSession(i, { startsAt: e.target.value })
                            }
                            className="rounded-xl"
                          />
                        </div>
                      </div>

                      {/* Image artiste avec drag & drop */}
                      <div className="mt-3">
                        <Label>Image de l’artiste</Label>
                        <div
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            const file = e.dataTransfer.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (ev) => {
                                updateSession(i, {
                                  artistImageFile: file,
                                  artistImagePreview:
                                    typeof ev.target?.result === "string"
                                      ? ev.target.result
                                      : undefined,
                                });
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                          className="border-2 border-dashed border-[#E5E7EB] rounded-xl p-4 text-center bg-gradient-to-br from-white to-[#f8fbff] mt-2"
                        >
                          <UploadCloud className="mx-auto mb-2 text-[#1261E1]" />
                          <p className="text-sm text-gray-700 font-medium">
                            Glissez-déposez une image ou cliquez
                          </p>
                          <Input
                            type="file"
                            accept="image/*"
                            className="mt-2 rounded-xl"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = (ev) => {
                                  updateSession(i, {
                                    artistImageFile: file,
                                    artistImagePreview:
                                      typeof ev.target?.result === "string"
                                        ? ev.target.result
                                        : undefined,
                                  });
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                          {s.artistImagePreview && (
                            <img
                              src={s.artistImagePreview as string}
                              className="mt-3 w-32 h-32 object-cover rounded-xl border mx-auto"
                              alt="Prévisualisation artiste"
                            />
                          )}
                        </div>
                      </div>

                      {/* Billets */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between">
                          <Label>Types de billets</Label>
                          <Button
                            type="button"
                            onClick={() => addCat(i)}
                            className="h-8 rounded-full bg-[#1261E1] text-white"
                          >
                            <Plus className="w-4 h-4 mr-1" /> Ajouter
                          </Button>
                        </div>
                        <div className="mt-2 space-y-2">
                          {(s.categories || []).map((c, j) => (
                            <div key={j} className="grid grid-cols-12 gap-2">
                              <div className="col-span-12 sm:col-span-5">
                                <Input
                                  placeholder="Nom du billet (VIP, Pass 1 jour...)"
                                  value={c.name}
                                  onChange={(e) =>
                                    updCat(i, j, { name: e.target.value })
                                  }
                                  className="rounded-xl"
                                />
                              </div>
                              <div className="col-span-8 sm:col-span-4">
                                <Input
                                  type="number"
                                  placeholder="Prix €"
                                  value={c.price || 0}
                                  onChange={(e) =>
                                    updCat(i, j, {
                                      price: parseFloat(e.target.value || "0"),
                                    })
                                  }
                                  className="rounded-xl"
                                />
                              </div>
                              <div className="col-span-4 sm:col-span-3 flex items-center justify-end">
                                <Button
                                  type="button"
                                  variant="destructive"
                                  onClick={() => rmCat(i, j)}
                                  className="h-8 rounded-full"
                                >
                                  Suppr.
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                  {sessions.length === 0 && (
                    <div className="text-sm text-gray-500">Aucun artiste ajouté.</div>
                  )}
                </div>
              </div>
            </>
          </div>
        )}


        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <Button type="submit" disabled={loading} className="flex-1 bg-[#1261E1] text-white rounded-full">
            {loading ? "Création..." : "Créer l’événement"}
          </Button>
          {ok && <div className="text-green-600 flex items-center gap-1"><CheckCircle2 /> Créé !</div>}
          {error && <div className="text-red-600 text-sm">{error}</div>}
        </div>
      </form>
      {/* ----------- Aperçu dynamique ----------- */}
      <div className="xl:col-span-4 bg-gradient-to-br from-[#f8fbff] to-white border rounded-2xl shadow-sm p-5 flex flex-col gap-4">
        {/* ================== PREVIEW (fidèle à ta version) ================== */}
        <div className="xl:col-span-4 bg-[#F7F8FA] rounded-2xl border border-[#E6EEF6] shadow-sm p-6 h-fit">
          <div className="text-sm font-bold text-[#1261E1] mb-3">Aperçu carte</div>

          {/* Visuel principal */}
          <div className="w-full aspect-[4/3] bg-white rounded-xl shadow-sm overflow-hidden flex items-center justify-center">
            {previews?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previews[0]} className="object-cover w-full h-full" alt="preview" />
            ) : (
              <span className="opacity-40 text-5xl">🎟️</span>
            )}
          </div>

          {/* En-tête + badge "En vente bientôt" */}
          <div className="mt-3">
            <div className="flex items-start justify-between">
              <div className="font-semibold text-[#0A0A0A] text-lg">
                {mode === "SPORT"
                  ? (artist || "Sélectionne un match")
                  : (artist || (mode === "FESTIVAL" ? "Nom du festival" : "Artiste / Tournée"))}
              </div>
              {isOnSaleSoon && (
                <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-[#FFF3C4] text-[#8A6D00] border border-yellow-300">
                  En vente bientôt
                </span>
              )}
            </div>

            {/* Catégorie (selon mode) */}
            <div className="text-xs text-gray-600 mt-0.5">
              {category ||
                (mode === "SPORT"
                  ? `SPORT - ${leagueLabel || "Ligue"}`
                  : mode === "FESTIVAL"
                    ? "FESTIVAL"
                    : "CONCERT")}
            </div>

            {/* Lieu / Ville */}
            <div className="text-sm text-gray-700 mt-1">
              {(venue || "SALLE")} — {(city || "VILLE")}
            </div>

            {/* Dates (affichage) */}
            <div className="text-xs text-gray-500">
              {dateRange ||
                (mode === "SPORT" ? "Date à venir" : mode === "FESTIVAL" ? "Dates à venir" : "Dates à venir")}
            </div>

            {/* Prix + Rareté */}
            <div className="mt-3 flex items-center gap-2">
              <div className="text-[#1261E1] font-bold text-xl">
                {fromPriceEuro ? EURO(parseFloat(fromPriceEuro || "0")) : "—"}
              </div>
              {scarcity && Number(scarcity) > 0 && (
                <span className="text-[11px] text-[#DC2626] bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                  Plus que {Number(scarcity)}
                </span>
              )}
            </div>

            {/* Chips / Labels sélectionnés */}
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {!!flags?.eTicket && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#EAF7FF] text-[#1261E1] border border-[#CDE6FF]">
                  eTicket
                </span>
              )}
              {!!flags?.collector && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F4EAFF] text-[#7E3AF2] border border-[#E5D6FF]">
                  Collector
                </span>
              )}
              {!!flags?.seatmap && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E9FFF6] text-[#0F9D77] border border-[#C8F4E6]">
                  Seatmap
                </span>
              )}
              {!!flags?.resale && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FFF1F2] text-[#BE123C] border border-[#FCA5A5]">
                  Revente
                </span>
              )}
            </div>

            {/* Spécifique FESTIVAL : Seatmap (si au moins un artiste a une seatmap) + Liste artistes */}
            {mode === "FESTIVAL" && (
              <>
                {/* Indication seatmap si présente dans une des sessions du festival */}
                {Array.isArray(sessions) && sessions.some(s => !!s.seatmapUrl) && (
                  <div className="mt-3">
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E9FFF6] text-[#0F9D77] border border-[#C8F4E6]">
                      Seatmap
                    </span>
                  </div>
                )}

                {/* Liste des artistes (avec miniatures si présentes) */}
                {Array.isArray(sessions) && sessions.length > 0 && (
                  <div className="mt-6">
                    <div className="font-semibold text-sm mb-2 text-[#1261E1]">Artistes du festival</div>
                    <ul className="space-y-2">
                      {sessions.map((s, i) => (
                        <li key={i} className="flex items-center gap-2">
                          {s.artistImagePreview ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={s.artistImagePreview as string}
                              alt={s.startsAtLabel || `Artiste #${i + 1}`}
                              className="w-8 h-8 object-cover rounded-full border"
                            />
                          ) : (
                            <span className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 text-gray-400 text-xs">?</span>
                          )}
                          <span className="text-gray-800 text-sm">
                            {s.startsAtLabel || `Artiste #${i + 1}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
