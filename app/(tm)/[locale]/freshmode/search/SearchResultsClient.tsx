"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";
// import CitySelector removed
import { trackFb, genEventId } from "@/lib/tracking/fb";
import { useTranslations, useLocale } from "next-intl";
import { Search, MapPin, Calendar, Filter, X } from "lucide-react"; // Added icons

type SearchEvent = {
  id?: string;
  slug?: string;
  artist?: string;
  name?: string;
  city?: string;
  venueName?: string;
  image_url?: string | null;
  dateRange?: string | null;
  first_session_at?: string | null;
  last_session_at?: string | null;
  min_price?: number | null;
  category?: string;
  type?: string;
  is_festival?: boolean;
};
type Facets = {
  months: { key: string; label: string; count: number }[];
  cities: { name: string; count: number }[];
};

type FetchResult = {
  ok: boolean;
  events: SearchEvent[];
  total: number;
  facets: Facets;
};

type FetchParams = {
  shop: string;
  q?: string;
  city?: string;
  month?: string;
  offset?: number;
  limit?: number;
};

const PAGE_SIZE = 24;
const RESULTS_ANCHOR_ID = "events-found";

function focusResults(afterMs = 60) {
  if (typeof window === "undefined") return;
  window.setTimeout(() => {
    const el =
      (document.getElementById(RESULTS_ANCHOR_ID) as HTMLElement | null) ??
      (document.querySelector("[data-events-found]") as HTMLElement | null);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    try {
      if ((el as any).tabIndex == null) (el as any).tabIndex = -1;
      (el as any).focus?.({ preventScroll: true });
    } catch { }
  }, afterMs);
}

async function fetchResults(params: FetchParams): Promise<FetchResult> {
  const sp = new URLSearchParams();
  sp.set("shop", params.shop);
  sp.set("limit", String(params.limit ?? PAGE_SIZE));
  sp.set("offset", String(params.offset ?? 0));
  if (params.q != null) sp.set("q", params.q);
  if (params.city != null) sp.set("city", params.city);
  if (params.month != null) sp.set("month", params.month);

  try {
    const res = await fetch(`/api/search?${sp.toString()}`, { cache: "no-store" });
    if (!res.ok)
      return { ok: false, events: [], total: 0, facets: { months: [], cities: [] } };
    const json = await res.json();
    return {
      ok: !!json?.ok,
      events: Array.isArray(json?.events) ? json.events : [],
      total:
        typeof json?.total === "number"
          ? json.total
          : Array.isArray(json?.events)
            ? json.events.length
            : 0,
      facets: {
        months: Array.isArray(json?.facets?.months) ? json.facets.months : [],
        cities: Array.isArray(json?.facets?.cities) ? json.facets.cities : [],
      },
    };
  } catch {
    return { ok: false, events: [], total: 0, facets: { months: [], cities: [] } };
  }
}

function formatCurrency(v: number | null | undefined, locale: string, currency: string) {
  if (v == null) return null;
  const euros = v >= 1000 ? v / 100 : v;
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(euros);
}
function keyOf(e: SearchEvent, i: number) {
  return e.id || e.slug || `${e.artist}-${e.name}-${i}`;
}

function Upper({ s }: { s?: string }) {
  return <span className="font-semibold">{(s || "").trim().toUpperCase()}</span>;
}

type SortKey = "relevance" | "price_asc" | "price_desc" | "name_asc" | "city_asc";

/* -------------------- HERO SLIDER (DROP-IN) -------------------- */
type Slide = { src: string; alt?: string };
function HeroSlider({
  slides,
  height = 400,
  autoPlayMs = 6000,
  className = "",
}: {
  slides: Slide[];
  height?: number;
  autoPlayMs?: number;
  className?: string;
}) {
  const safeSlides = useMemo(() => slides.filter(Boolean), [slides]);
  const [index, setIndex] = useState(0);
  const hoverRef = useRef(false);
  const touchStartX = useRef<number | null>(null);

  const go = (i: number) => {
    if (!safeSlides.length) return;
    setIndex((prev) => {
      const len = safeSlides.length;
      const next = ((i % len) + len) % len;
      return next;
    });
  };
  const next = () => go(index + 1);
  const prev = () => go(index - 1);

  useEffect(() => {
    if (safeSlides.length <= 1) return;
    const id = window.setInterval(() => {
      if (!hoverRef.current) next();
    }, autoPlayMs);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, autoPlayMs, safeSlides.length]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") next();
    if (e.key === "ArrowLeft") prev();
  };
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current == null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) (delta < 0 ? next : prev)();
    touchStartX.current = null;
  };

  if (safeSlides.length === 0) return null;

  return (
    <div
      className={`w-full mb-6 rounded-2xl overflow-hidden shadow-lg ${className}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Hero"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => (hoverRef.current = true)}
      onMouseLeave={() => (hoverRef.current = false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="relative w-full" style={{ height }}>
        <div
          className="h-full w-full flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {safeSlides.map((s, i) => (
            <div key={i} className="relative shrink-0 grow-0 basis-full h-full">
              <Image
                src={s.src}
                alt={s.alt || `slide-${i + 1}`}
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-black/10" />
            </div>
          ))}
        </div>

        {safeSlides.length > 1 && (
          <>
            <button
              aria-label="Previous slide"
              onClick={prev}
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/20 backdrop-blur-md text-white p-3 hover:bg-white/40 transition focus:outline-none"
            >
              ‹
            </button>
            <button
              aria-label="Next slide"
              onClick={next}
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/20 backdrop-blur-md text-white p-3 hover:bg-white/40 transition focus:outline-none"
            >
              ›
            </button>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {safeSlides.map((_, i) => (
                <button
                  key={i}
                  aria-label={`Go to slide ${i + 1}`}
                  onClick={() => go(i)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/50"
                    }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
/* --------------------------------------------------------------- */

export default function SearchResultsClient(props: { locale: string; shop: string; initialQ: string }) {
  const { locale, shop, initialQ } = props;
  const router = useRouter();
  const sp = useSearchParams();
  const t = useTranslations("tm");
  const loc = useLocale();

  const qParam = (sp.get("q") ?? initialQ ?? "").toString().trim();
  const cityParam = (sp.get("city") ?? "").toString().trim();
  const monthParam = (sp.get("month") ?? "").toString().trim();

  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<SearchEvent[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<SortKey>("relevance");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [facets, setFacets] = useState<Facets>({ months: [], cities: [] });

  const counterRef = useRef<HTMLSpanElement>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const seenOnce = useRef<Set<string>>(new Set());
  const loadMoreSentinel = useRef<HTMLDivElement | null>(null);

  const qNorm = qParam.toLowerCase();
  const cityNorm = cityParam.toLowerCase();
  const showTitleTerm = qParam || cityParam || monthParam;

  // 1er chargement / reset sur changement de filtres
  useEffect(() => {
    let alive = true;

    const run = async () => {
      setLoading(true);
      setErrorText(null);
      setPage(0);
      setEvents([]);
      setHasMore(false);

      // ✅ Tracking Search
      if (qParam || cityParam || monthParam) {
        trackFb(
          "acces-concert",
          "Search",
          {
            search_string: qParam || `${cityParam || ""} ${monthParam || ""}`.trim(),
            search_city: cityParam || undefined,
            content_category: "event",
            content_name: qParam || cityParam || monthParam,
            currency: "EUR",
          },
          {
            eventId: genEventId("SEARCH"),
            shopSlug: "acces-concert",
            templateSlug: "freshmode",
          }
        );
      }

      const res = await fetchResults({
        shop,
        q: qParam,
        city: cityParam,
        month: monthParam,
        offset: 0,
        limit: PAGE_SIZE,
      });
      if (!alive) return;
      if (!res.ok) setErrorText("Impossible de charger les résultats.");
      setEvents(res.events);
      setTotal(res.total);
      setFacets(res.facets);
      setHasMore(res.events.length === PAGE_SIZE && res.total > PAGE_SIZE);
      focusResults(80);
      setLoading(false);
    };

    run();
    return () => {
      alive = false;
    };
  }, [shop, qParam, cityParam, monthParam]);

  // Pagination infinie
  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    const nextPage = page + 1;
    const res = await fetchResults({
      shop,
      q: qParam,
      city: cityParam,
      month: monthParam,
      offset: nextPage * PAGE_SIZE,
      limit: PAGE_SIZE,
    });
    setEvents((prev) => [...prev, ...res.events]);
    setHasMore((nextPage + 1) * PAGE_SIZE < (res.total || 0));
    setPage(nextPage);
    setLoading(false);
  }, [loading, hasMore, page, shop, qParam, cityParam, monthParam]);

  // ✅ Tracking ViewContent
  useEffect(() => {
    if (!events?.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const contentId = el.dataset.contentId || "";
          const contentName = el.dataset.contentName || "";
          const priceStr = el.dataset.price || "";
          const price = priceStr ? Number(priceStr) : undefined;

          if (!contentId || seenOnce.current.has(contentId)) return;
          seenOnce.current.add(contentId);

          trackFb(
            "acces-concert",
            "ViewContent",
            {
              content_ids: [contentId],
              content_type: "product",
              content_category: "event",
              content_name: contentName,
              contents: [{ id: contentId, quantity: 1, item_price: price ?? 0 }],
              value: price ?? 0,
              currency: "EUR",
            },
            {
              eventId: genEventId("VC"),
              shopSlug: "acces-concert",
              templateSlug: "freshmode",
            }
          );
        });
      },
      { root: null, threshold: 0.5 }
    );

    events.forEach((e, i) => {
      const key = keyOf(e, i);
      const el = itemRefs.current[key];
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [events]);

  // Tri client
  const sorted = useMemo(() => {
    const arr = [...events];
    switch (sort) {
      case "price_asc":
        return arr.sort((a, b) => (a.min_price ?? Infinity) - (b.min_price ?? Infinity));
      case "price_desc":
        return arr.sort((a, b) => (b.min_price ?? -Infinity) - (a.min_price ?? -Infinity));
      case "name_asc":
        return arr.sort((a, b) =>
          (a.artist || a.name || "").localeCompare(b.artist || b.name || "", "fr")
        );
      case "city_asc":
        return arr.sort((a, b) => (a.city || "").localeCompare(b.city || "", "fr"));
      default:
        return arr;
    }
  }, [events, sort]);

  // Anim compteur
  useEffect(() => {
    if (counterRef.current && total >= 0) {
      gsap.fromTo(
        counterRef.current,
        { innerText: 0 },
        { innerText: total, duration: 0.6, snap: { innerText: 1 }, ease: "power2.out" }
      );
    }
  }, [total]);

  // Libellés
  const isCityOnly = !!cityNorm && !qNorm && !monthParam;
  const titleLabel = isCityOnly ? (
    <>
      {t("yourOutingsIn")} « <Upper s={cityParam} /> »
    </>
  ) : showTitleTerm ? (
    <>
      {t("search")} : « <Upper s={showTitleTerm} /> »
    </>
  ) : (
    <>{t("eventsFound")}</>
  );
  const counterLabel = loading ? (
    t("loading") || "Chargement…"
  ) : (
    <>
      <span ref={counterRef}>{total}</span> {t("eventsFound")}
      {isCityOnly ? (
        <> {t("yourOutingsIn").toLowerCase()} « {cityParam.toUpperCase()} »</>
      ) : showTitleTerm ? (
        <> — « {showTitleTerm.toUpperCase()} »</>
      ) : null}
      .
    </>
  );

  // Actions filtres → URL
  const updateParam = (key: string, val: string) => {
    const url = new URL(window.location.href);
    if (val) url.searchParams.set(key, val);
    else url.searchParams.delete(key);
    router.replace(url.toString(), { scroll: false });
    focusResults(80);
  };
  const onChangeCity = (v: string) => updateParam("city", v);
  const onChangeMonth = (v: string) => updateParam("month", v);
  const clearFilters = () => {
    const url = new URL(window.location.href);
    ["q", "city", "month"].forEach((k) => url.searchParams.delete(k));
    router.replace(url.toString(), { scroll: false });
    focusResults(80);
  };

  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 md:px-6 py-6 bg-white min-h-screen">
      {/* Fil d’Ariane */}
      <nav className="mb-6 mt-1 text-sm text-gray-500 font-medium tracking-wide">
        <Link href={`/${locale}/${shop}/home`} className="hover:text-black transition">
          {t("breadcrumbs.home")}
        </Link>
        <span className="mx-2 text-gray-300">/</span>
        <span className="text-black">{t("search")}</span>
      </nav>

      {/* Hero slider */}
      <HeroSlider
        height={320}
        autoPlayMs={6000}
        slides={[
          { src: "/images/orelsan_p.png", alt: "ORELSAN HERO" },
          { src: "/images/hero thweekend.jpeg", alt: "THE-WEKK-END-LIVE" },
          { src: "/images/hero-gims.jpeg", alt: "WINTER-TOUR" },
          { src: "/images/aya.jpeg", alt: "AYA NAKAMURA" },
        ]}
      />

      {/* Titre & Compteur */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-black text-black tracking-tight mb-2">
            {titleLabel}
          </h1>
          <div id={RESULTS_ANCHOR_ID} data-events-found className="inline-flex items-center gap-2 text-gray-500 text-sm font-medium">
            <span ref={counterRef}>{total}</span> résultats trouvés
          </div>
        </div>

        {(qParam || cityParam || monthParam) && (
          <button
            onClick={clearFilters}
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-full border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50 transition text-gray-700"
          >
            <X className="w-4 h-4" />
            {t("filters.clear") || "Effacer les filtres"}
          </button>
        )}
      </div>

      <div className="h-px bg-gray-100 w-full mb-6" />

      {/* Filtres + Tri */}
      <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ville */}
        <div className="relative">
          <label className="mb-1.5 block text-xs font-bold uppercase text-gray-400 tracking-wider font-mono">{t("filters.cities")}</label>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 p-3 pl-10 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition"
              aria-label={t("filters.cities")}
              value={cityParam}
              onChange={(e) => onChangeCity(e.target.value)}
            >
              <option value="">{t("filters.citiesAll") || "Toutes les villes"}</option>
              {facets.cities.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} {c.count > 0 ? `(${c.count})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mois */}
        <div className="relative">
          <label className="mb-1.5 block text-xs font-bold uppercase text-gray-400 tracking-wider font-mono">{t("filters.dates")}</label>
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 p-3 pl-10 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition"
              aria-label={t("filters.dates")}
              value={monthParam}
              onChange={(e) => onChangeMonth(e.target.value)}
            >
              <option value="">{t("date.all")}</option>
              {facets.months.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label} {m.count > 0 ? `(${m.count})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Tri */}
        <div className="relative lg:col-start-4">
          <label className="mb-1.5 block text-xs font-bold uppercase text-gray-400 tracking-wider font-mono">{t("sort.relevance")}</label>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              className="w-full appearance-none rounded-xl border border-gray-200 bg-gray-50 p-3 pl-10 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition"
              aria-label={t("sort.relevance")}
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="relevance">{t("sort.relevance")}</option>
              <option value="price_asc">{t("sort.price")} ↑</option>
              <option value="price_desc">{t("sort.price")} ↓</option>
              <option value="name_asc">{t("sort.popular")}</option>
              <option value="city_asc">{t("filters.cities")}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Résultats */}
      <section className="mt-6 space-y-4">
        {errorText && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center gap-2">
            <span className="font-bold">Erreur :</span> {errorText}
          </div>
        )}

        {loading && events.length === 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] w-full rounded-2xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && sorted.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center text-gray-500">
            {qParam || cityParam || monthParam ? (
              <>
                Aucun résultat pour cette recherche.{" "}
                <button onClick={clearFilters} className="text-black font-semibold underline hover:no-underline">
                  {t("reset") || "Réinitialiser les filtres"}
                </button>
              </>
            ) : (
              <>{t("empty") || "Aucun événement disponible pour le moment."}</>
            )}
          </div>
        )}

        {sorted.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sorted.map((e, i) => {
              const artist = e.artist || e.name || "Événement";
              const city = e.city || "";
              const venue = e.venueName || "";
              const date =
                formatDateRange(e.first_session_at, e.last_session_at, loc, t) ||
                e.dateRange ||
                "";
              const priceTxt = formatCurrency(e.min_price ?? null, loc, "EUR");
              const idOr = e.slug || e.id || "";
              const catVal = ((e as any).category ?? "")?.toString().toLowerCase();
              const typeVal = ((e as any).type ?? "")?.toString().toLowerCase();
              const isFestival =
                typeVal === "festival" ||
                catVal.includes("festival") ||
                (e as any).is_festival === true;
              const href = idOr
                ? isFestival
                  ? `/${locale}/${shop}/festivals/${encodeURIComponent(idOr)}`
                  : `/${locale}/${shop}/events/${encodeURIComponent(idOr)}`
                : isFestival
                  ? `/${locale}/${shop}/festivals`
                  : `/${locale}/${shop}/events`;
              const itemKey = keyOf(e, i);
              const contentId = e.id || e.slug || itemKey;

              return (
                <div
                  key={itemKey}
                  ref={(el) => {
                    itemRefs.current[itemKey] = el;
                  }}
                  data-content-id={contentId}
                  data-content-name={artist}
                  data-price={e.min_price ?? ""}
                  className="group relative flex flex-col bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
                    {e.image_url ? (
                      <Image
                        src={e.image_url}
                        alt={artist}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-gray-300">
                        <Search className="h-10 w-10 opacity-20" />
                      </div>
                    )}
                    {/* Badge Prix */}
                    {e.min_price && (
                      <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-black shadow-sm">
                        dès {priceTxt}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col flex-1 p-5">
                    <h3 className="text-lg font-bold text-black leading-tight line-clamp-2 mb-2 group-hover:text-gray-700 transition">
                      {artist}
                    </h3>

                    <div className="text-sm font-medium text-gray-500 mb-1 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {date}
                    </div>

                    <div className="text-xs text-gray-400 flex items-center gap-1.5 mb-4">
                      <MapPin className="w-3.5 h-3.5" />
                      <span className="truncate">
                        {venue}{venue && city ? " — " : ""}{city}
                      </span>
                    </div>

                    <div className="mt-auto pt-4 border-t border-gray-50 flex items-center justify-between gap-2">
                      <div className="flex gap-1.5">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">E-Ticket</span>
                        <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100">Choix</span>
                      </div>

                      <Link
                        href={href}
                        prefetch
                        className="rounded-full bg-black text-white px-5 py-2 text-sm font-bold hover:bg-gray-800 hover:scale-105 active:scale-95 transition-all"
                      >
                        Réserver
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {hasMore && (
          <div className="mt-8 text-center pb-8">
            <div ref={loadMoreSentinel} className="h-4 w-full" />
            <button
              disabled={loading}
              onClick={loadMore}
              className="inline-flex items-center justify-center rounded-full border-2 border-black bg-white px-8 py-3 text-sm font-bold text-black hover:bg-black hover:text-white disabled:opacity-50 transition-all uppercase tracking-wide"
            >
              {loading ? (t("loading") || "Chargement…") : t("seeMore") || "Voir plus d'événements"}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function formatDateRange(
  firstIso: string | null | undefined,
  lastIso: string | null | undefined,
  locale: string,
  t: ReturnType<typeof useTranslations>
) {
  if (!firstIso || !lastIso) return "";
  const f = new Date(firstIso);
  const l = new Date(lastIso);
  if (Number.isNaN(f.getTime()) || Number.isNaN(l.getTime())) return "";
  // Force French format mostly or use locale
  const fmt = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" });

  if (f.getTime() === l.getTime()) return fmt.format(f);

  return `${fmt.format(f)} - ${fmt.format(l)}`;
}
