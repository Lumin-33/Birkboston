// app/api/auth/validate-invite/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Typage minimal des colonnes sélectionnées
type InviteRow = {
  id: string;
  email: string;
  invited_by: string | null;
  expires_at: string | null;
  consumed: boolean | null;
};

// GET /api/auth/validate-invite?token=...
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "";

  if (!token) {
    return NextResponse.json({ error: "Token manquant" }, { status: 400 });
  }

  const admin = createClient<Database>(SUPABASE_URL, SERVICE_ROLE);

  // On caste la table en any pour éviter l'inférence never
  const { data, error } = await admin
    .from("collaborator_invites" as any)
    .select("id, email, invited_by, expires_at, consumed")
    .eq("token", token)
    .maybeSingle();

  const invite = (data ?? null) as InviteRow | null;

  if (error || !invite) {
    return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 404 });
  }

  const expired = invite.expires_at ? new Date(invite.expires_at) < new Date() : false;
  if (invite.consumed || expired) {
    return NextResponse.json({ error: "Lien invalide ou expiré" }, { status: 410 });
  }

  return NextResponse.json({ valid: true, email: invite.email });
}
