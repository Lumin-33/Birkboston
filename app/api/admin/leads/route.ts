/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/leads/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function serviceSupabase() {
  return createClient<any>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// cursor = base64("created_at|id")
function encodeCursor(created_at: string, id: string) {
  return Buffer.from(`${created_at}|${id}`).toString("base64url");
}
function decodeCursor(cursor?: string | null) {
  if (!cursor) return null;
  try {
    const [created_at, id] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
    return { created_at, id };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const supabase = serviceSupabase();

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") || 25), 1), 100);
  const cursor = decodeCursor(searchParams.get("cursor"));
  const statusParam = (searchParams.get("status") || "").trim(); // ex: "paid,complete"
  const q = (searchParams.get("q") || "").trim();
  const sort = (searchParams.get("sort") || "created_at_desc").toLowerCase();
  // sort ∈ created_at_desc (defaut) | amount_desc | amount_asc

  const statuses = statusParam
    ? statusParam.split(",").map(s => s.trim()).filter(Boolean)
    : [];

  // Base select
  // IMPORTANT: keyset pagination => tri stable (created_at + id)
  const isCreatedAtDesc = sort === "created_at_desc";
  let query = supabase
    .from("checkout_leads" as any)
    .select("*")
    .limit(limit + 1)
    .order("created_at", { ascending: !isCreatedAtDesc })
    .order("id", { ascending: !isCreatedAtDesc });

  // Filtres index-friendly
  if (statuses.length) {
    query = query.in("status", statuses as any);
  }

  // Recherche full-text simple sur colonnes courtes (index possible via trigram/btree)
  if (q) {
    // email / order_id / lead_human_order_id
    // postgrest .or(...) nécessite un format "col.ilike.*term*,col2.ilike.*term*"
    const like = `%${q}%`;
    query = query.or(
      [
        `email.ilike.${like}`,
        `order_id.ilike.${like}`,
        `lead_human_order_id.ilike.${like}`,
      ].join(",")
    );
  }

  // Keyset: applique le curseur (2-clauses avec OR)
  if (cursor?.created_at && cursor?.id) {
    const ts = cursor.created_at;
    const id = cursor.id;

    if (isCreatedAtDesc) {
      // created_at < ts OR (created_at = ts AND id < id)
      query = query.or(
        `and(created_at.lt.${ts}),and(created_at.eq.${ts},id.lt.${id})`
      );
    } else {
      // asc
      query = query.or(
        `and(created_at.gt.${ts}),and(created_at.eq.${ts},id.gt.${id})`
      );
    }
  }

  // Tri alternatif sur amount => on garde created_at/id pour le cursor, mais on ajoute un tri secondaire côté client
  // Pour rester simple: on récupère et on retrie en mémoire si sort by amount
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let rows = data || [];
  if (sort === "amount_desc") {
    rows = rows.sort((a: any, b: any) => (b.amount ?? 0) - (a.amount ?? 0));
  } else if (sort === "amount_asc") {
    rows = rows.sort((a: any, b: any) => (a.amount ?? 0) - (b.amount ?? 0));
  }

  const hasMore = rows.length > limit;
  const slice = rows.slice(0, limit);

  const nextCursor = hasMore
    ? encodeCursor(String(slice[slice.length - 1].created_at), String(slice[slice.length - 1].id))
    : null;

  return NextResponse.json({
    items: slice,
    nextCursor,
    hasMore,
  });
}