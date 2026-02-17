// app/api/dashboard/events/[eventId]/sync-categories/route.ts
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/* -----------------------------------------------------------
   Supabase (service role)
----------------------------------------------------------- */
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL as string,
  process.env.SUPABASE_SERVICE_ROLE_KEY as string,
  { auth: { persistSession: false } }
);

/* -----------------------------------------------------------
   Utils
----------------------------------------------------------- */
const NBSP = String.fromCharCode(160);
const NNBSP = String.fromCharCode(8239);
const FROM = "àâäáãåçèéêëìíîïñòóôöõùúûüýÿ";
const TO = "aaaaaaceeeeiiiinooooouuuuyy";

function normLabel(s?: string | null) {
  if (!s) return "";
  return s
    .replaceAll(NBSP, " ")
    .replaceAll(NNBSP, " ")
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[àâäáãåçèéêëìíîïñòóôöõùúûüýÿ]/g, (c) => {
      const i = FROM.indexOf(c);
      return i >= 0 ? TO[i] : c;
    })
    .trim()
    .toLowerCase();
}

/** Normalise vers des **centimes**. "49,90" → 4990 ; 4900 → 4900. */
function normalizeToCents(value: any): number {
  if (value == null) return 0;
  const n = Number(String(value).replace(",", ".").trim());
  if (!isFinite(n) || n <= 0) return 0;
  return n < 100 ? Math.round(n * 100) : Math.round(n);
}

type SessionRow = {
  id: string;
  event_id: string;
  starts_at: string | null;
  starts_at_label: string | null;
  categories: any[] | null;
};

type CatRow = {
  id: string;
  session_id: string;
  name: string;
  price: number | null;
  is_sold_out: boolean | null;
  category_code: string | null;
  sold_out_message: string | null;
};

type EventRow = {
  id: string;
  artist: string | null;
  slug: string | null;
  shop_id: string;
};

type Body = {
  /** UUID explicite de l’event source (acces-concert) */
  srcEventId?: string;
  /** Recherche par artiste (préférence si présent) */
  srcArtist?: string;
  /** OU recherche par slug exact côté acces-concert */
  srcSlug?: string;
  /** Preview uniquement */
  dryRun?: boolean;
};

/* -----------------------------------------------------------
   Route
----------------------------------------------------------- */
export async function POST(
  req: NextRequest,
  { params }: { params: { eventId: string } }
) {
  try {
    const eventIdTgt = params.eventId;
    if (!eventIdTgt) {
      return NextResponse.json({ error: "eventId manquant dans l’URL" }, { status: 400 });
    }

    const { srcEventId: rawSrcId, srcArtist: rawSrcArtist, srcSlug: rawSrcSlug, dryRun = false } =
      ((await req.json().catch(() => ({}))) as Body) || {};

    // 1) Event cible
    const { data: tgtEvent, error: tgtEventErr } = await supabaseAdmin
      .from("events")
      .select("id,artist,slug,shop_id")
      .eq("id", eventIdTgt)
      .single()
      .returns<EventRow>();
    if (tgtEventErr || !tgtEvent) {
      return NextResponse.json({ error: "Event cible introuvable", detail: tgtEventErr }, { status: 404 });
    }

    // 2) Résolution event source (shop acces-concert)
    const { data: srcShop, error: shopErr } = await supabaseAdmin
      .from("shops")
      .select("id")
      .eq("slug", "acces-concert")
      .maybeSingle();

    if (shopErr) {
      return NextResponse.json({ error: "Lecture shop acces-concert impossible", detail: shopErr }, { status: 500 });
    }
    if (!srcShop?.id) {
      return NextResponse.json({ error: "Shop 'acces-concert' introuvable" }, { status: 404 });
    }

    let eventIdSrc = (rawSrcId || "").trim();
    const srcArtist = (rawSrcArtist || "").trim();
    const srcSlug = (rawSrcSlug || "").trim();

    // a) UUID explicite prioritaire
    if (!eventIdSrc) {
      // b) Recherche par artiste / slug fournis depuis l’UI
      if (srcArtist || srcSlug) {
        const q = supabaseAdmin
          .from("events")
          .select("id,artist,slug,created_at")
          .eq("shop_id", srcShop.id)
          .order("created_at", { ascending: false })
          .limit(50);

        if (srcSlug) q.eq("slug", srcSlug);
        // pour l'artiste on fait un ILIKE souple
        if (srcArtist) q.ilike("artist", `%${srcArtist}%`);

        const { data: matches, error: matchErr } = await q.returns<(EventRow & { created_at: string })[]>();
        if (matchErr) {
          return NextResponse.json({ error: "Recherche source par artiste/slug KO", detail: matchErr }, { status: 500 });
        }
        eventIdSrc = matches?.[0]?.id || "";
      }
    }

    // c) Fallback: auto-déduction via artiste/slug de la cible (comportement historique)
    if (!eventIdSrc) {
      const artistLike = (tgtEvent.artist || "").trim();
      const slugEq = (tgtEvent.slug || "").trim();

      const { data: candidates, error: evErr } = await supabaseAdmin
        .from("events")
        .select("id,artist,slug,created_at")
        .eq("shop_id", srcShop.id)
        .order("created_at", { ascending: false })
        .limit(50)
        .returns<(EventRow & { created_at: string })[]>();
      if (evErr) return NextResponse.json({ error: "Lecture events source impossible", detail: evErr }, { status: 500 });

      const pick =
        candidates?.find((e) => e.artist && artistLike && e.artist.toLowerCase() === artistLike.toLowerCase()) ||
        candidates?.find((e) => e.slug && slugEq && e.slug === slugEq) ||
        candidates?.[0];

      eventIdSrc = pick?.id || "";
    }

    if (!eventIdSrc) {
      return NextResponse.json(
        { error: "Event source introuvable", hint: "Passe `srcEventId`, ou bien `srcArtist`/`srcSlug`." },
        { status: 404 }
      );
    }

    // 3) Sessions SRC/TGT
    const [{ data: srcSess, error: srcSessErr }, { data: tgtSess, error: tgtSessErr }] = await Promise.all([
      supabaseAdmin
        .from("event_sessions")
        .select("id,event_id,starts_at,starts_at_label,categories")
        .eq("event_id", eventIdSrc)
        .returns<SessionRow[]>(),
      supabaseAdmin
        .from("event_sessions")
        .select("id,event_id,starts_at,starts_at_label,categories")
        .eq("event_id", eventIdTgt)
        .returns<SessionRow[]>(),
    ]);
    if (srcSessErr) return NextResponse.json({ error: "Sessions source KO", detail: srcSessErr }, { status: 500 });
    if (tgtSessErr) return NextResponse.json({ error: "Sessions cible KO", detail: tgtSessErr }, { status: 500 });

    const srcByTime = new Map<string, SessionRow>();
    const srcByLabel = new Map<string, SessionRow>();
    for (const s of srcSess || []) {
      const key = s.starts_at ? new Date(s.starts_at).toISOString() : "";
      if (key) srcByTime.set(key, s);
      const ln = normLabel(s.starts_at_label);
      if (ln) srcByLabel.set(ln, s);
    }

    // 4) Mapping des sessions
    const mapping: Array<{ src: SessionRow; tgt: SessionRow }> = [];
    for (const t of tgtSess || []) {
      let match: SessionRow | undefined;
      const key = t.starts_at ? new Date(t.starts_at).toISOString() : "";
      if (key && srcByTime.has(key)) match = srcByTime.get(key);
      if (!match) {
        const ln = normLabel(t.starts_at_label);
        if (ln && srcByLabel.has(ln)) match = srcByLabel.get(ln);
      }
      if (match) mapping.push({ src: match, tgt: t });
    }

    // 5) Catégories SRC/TGT
    const srcIds = mapping.map((m) => m.src.id);
    const tgtIds = mapping.map((m) => m.tgt.id);

    const [{ data: srcCats, error: srcCatErr }, { data: tgtCats, error: tgtCatErr }] = await Promise.all([
      srcIds.length
        ? supabaseAdmin
            .from("event_session_categories")
            .select("id,session_id,name,price,is_sold_out,category_code,sold_out_message")
            .in("session_id", srcIds)
            .returns<CatRow[]>()
        : Promise.resolve({ data: [] as CatRow[], error: null }),
      tgtIds.length
        ? supabaseAdmin
            .from("event_session_categories")
            .select("id,session_id,name,price,is_sold_out,category_code,sold_out_message")
            .in("session_id", tgtIds)
            .returns<CatRow[]>()
        : Promise.resolve({ data: [] as CatRow[], error: null }),
    ]);
    if (srcCatErr) return NextResponse.json({ error: "Catégories source KO", detail: srcCatErr }, { status: 500 });
    if (tgtCatErr) return NextResponse.json({ error: "Catégories cible KO", detail: tgtCatErr }, { status: 500 });

    const srcBySession = new Map<string, CatRow[]>();
    for (const c of srcCats || []) {
      if (!srcBySession.has(c.session_id)) srcBySession.set(c.session_id, []);
      srcBySession.get(c.session_id)!.push(c);
    }
    const tgtBySession = new Map<string, CatRow[]>();
    for (const c of tgtCats || []) {
      if (!tgtBySession.has(c.session_id)) tgtBySession.set(c.session_id, []);
      tgtBySession.get(c.session_id)!.push(c);
    }

    function getSourceCatsForSession(src: SessionRow) {
      const tableCats = srcBySession.get(src.id) || [];
      if (tableCats.length > 0) {
        return tableCats.map((c) => ({
          name: c.name,
          price: normalizeToCents(c.price),
          is_sold_out: !!c.is_sold_out,
          category_code: c.category_code,
          sold_out_message: c.sold_out_message ?? null,
        }));
      }
      const jsonCats = Array.isArray(src.categories) ? src.categories : [];
      return jsonCats.map((j: any) => ({
        name: String(j?.name ?? "").trim(),
        price: normalizeToCents(j?.price),
        is_sold_out: !!j?.is_sold_out,
        category_code: j?.id ? String(j.id) : null,
        sold_out_message: j?.sold_out_message ?? null,
      }));
    }

    // 6) Plan d’actions
    const inserts: Array<Omit<CatRow, "id">> = [];
    const updates: Array<{ id: string; patch: Partial<Omit<CatRow, "id" | "session_id">> }> = [];

    const perSessionJsonAfter = new Map<
      string,
      Array<{ id: string; name: string; price: number; is_sold_out: boolean; sold_out_message: string | null }>
    >();

    for (const { src, tgt } of mapping) {
      const sourceCats = getSourceCatsForSession(src).filter((x) => x.name);
      const existing = (tgtBySession.get(tgt.id) || []).reduce<Record<string, CatRow>>((acc, c) => {
        acc[c.name] = c;
        return acc;
      }, {});

      for (const sc of sourceCats) {
        const cur = existing[sc.name];
        const price = normalizeToCents(sc.price);

        if (!cur) {
          inserts.push({
            session_id: tgt.id,
            name: sc.name,
            price,
            is_sold_out: !!sc.is_sold_out,
            category_code: sc.category_code ?? null,
            sold_out_message: sc.sold_out_message ?? null,
          } as any);
        } else {
          const needUpdate =
            normalizeToCents(cur.price ?? 0) !== price ||
            !!cur.is_sold_out !== !!sc.is_sold_out ||
            (cur.category_code || "") !== (sc.category_code || "") ||
            (cur.sold_out_message || null) !== (sc.sold_out_message || null);

          if (needUpdate) {
            updates.push({
              id: cur.id,
              patch: {
                price,
                is_sold_out: !!sc.is_sold_out,
                category_code: sc.category_code ?? null,
                sold_out_message: sc.sold_out_message ?? null,
              },
            });
          }
        }
      }

      // JSON final simulé
      const finalCats = [
        ...(tgtBySession.get(tgt.id) || []).map((c) => ({
          id: c.category_code || c.name,
          name: c.name,
          price: normalizeToCents(c.price),
          is_sold_out: !!c.is_sold_out,
          sold_out_message: c.sold_out_message ?? null,
        })),
      ];

      for (const u of updates.filter((x) => (tgtBySession.get(tgt.id) || []).some((c) => c.id === x.id))) {
        const baseName = (tgtBySession.get(tgt.id) || []).find((c) => c.id === u.id)?.name;
        const idx = finalCats.findIndex((fc) => fc.name === baseName);
        if (idx >= 0) {
          const base = finalCats[idx];
          finalCats[idx] = {
            ...base,
            price: u.patch.price != null ? normalizeToCents(u.patch.price) : base.price,
            is_sold_out: u.patch.is_sold_out ?? base.is_sold_out,
            id: ((u.patch as any)?.category_code as string) || base.id,
            sold_out_message:
              u.patch.sold_out_message !== undefined ? (u.patch.sold_out_message as any) : base.sold_out_message,
          };
        }
      }
      for (const ins of inserts.filter((x) => x.session_id === tgt.id)) {
        finalCats.push({
          id: ins.category_code || ins.name,
          name: ins.name,
          price: normalizeToCents(ins.price),
          is_sold_out: !!ins.is_sold_out,
          sold_out_message: ins.sold_out_message ?? null,
        });
      }

      finalCats.sort((a, b) => a.name.localeCompare(b.name));
      perSessionJsonAfter.set(tgt.id, finalCats);
    }

    if (dryRun) {
      return NextResponse.json({
        ok: true,
        dryRun: true,
        mappingCount: mapping.length,
        toInsert: inserts.length,
        toUpdate: updates.length,
        preview: Array.from(perSessionJsonAfter.entries()).slice(0, 5).map(([sid, cats]) => ({
          session_id: sid,
          categories_json: cats,
        })),
      });
    }

    // 7) INSERTS
    if (inserts.length) {
      const { error: insErr } = await supabaseAdmin
        .from("event_session_categories")
        .insert(
          inserts.map((x) => ({
            session_id: x.session_id,
            name: x.name,
            price: normalizeToCents(x.price),
            is_sold_out: !!x.is_sold_out,
            category_code: x.category_code,
            sold_out_message: x.sold_out_message ?? null,
          }))
        );
      if (insErr) return NextResponse.json({ error: "Insert catégories KO", detail: insErr }, { status: 500 });
    }

    // 8) UPDATES
    for (const chunk of chunkArray(updates, 100)) {
      const { error: upErr } = await supabaseAdmin
        .from("event_session_categories")
        .upsert(
          chunk.map((u) => ({
            id: u.id,
            price: u.patch.price != null ? normalizeToCents(u.patch.price) : undefined,
            is_sold_out: u.patch.is_sold_out,
            category_code: u.patch.category_code,
            sold_out_message: u.patch.sold_out_message,
          })),
          { onConflict: "id" }
        );
      if (upErr) return NextResponse.json({ error: "Update catégories KO", detail: upErr }, { status: 500 });
    }

    // 9) JSONB session.categories
    for (const [sid, cats] of perSessionJsonAfter.entries()) {
      const { error: jErr } = await supabaseAdmin
        .from("event_sessions")
        .update({
          categories: cats.map((c) => ({
            id: c.id,
            name: c.name,
            price: normalizeToCents(c.price),
            is_sold_out: c.is_sold_out,
            sold_out_message: c.sold_out_message ?? null,
          })),
          updated_at: new Date().toISOString(),
        })
        .eq("id", sid);
      if (jErr) return NextResponse.json({ error: "Maj JSON categories KO", detail: jErr }, { status: 500 });
    }

    // 10) from_price = min(price>0) en centimes
    const { data: minData, error: minErr } = await supabaseAdmin
      .from("event_session_categories")
      .select("price")
      .in("session_id", tgtIds)
      .gt("price", 0)
      .order("price", { ascending: true })
      .limit(1);
    if (minErr) return NextResponse.json({ error: "Lecture min price KO", detail: minErr }, { status: 500 });

    const minPrice = minData?.[0]?.price ? normalizeToCents(minData[0].price) : 0;

    const { error: evErr } = await supabaseAdmin
      .from("events")
      .update({ from_price: minPrice, updated_at: new Date().toISOString() })
      .eq("id", eventIdTgt);
    if (evErr) return NextResponse.json({ error: "Maj from_price KO", detail: evErr }, { status: 500 });

    return NextResponse.json({
      ok: true,
      mappingCount: mapping.length,
      inserted: inserts.length,
      updated: updates.length,
      new_from_price: minPrice,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Erreur serveur" }, { status: 500 });
  }
}

/* -----------------------------------------------------------
   Helpers
----------------------------------------------------------- */
function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
