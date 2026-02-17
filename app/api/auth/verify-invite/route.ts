// app/api/auth/verify-invite/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";

export async function POST(req: Request) {
  try {
    const { token } = await req.json();

    if (!token) {
      return NextResponse.json(
        { error: "Token manquant" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    const { data: invite, error } = await supabase
      .from("collaborator_invites")
      .select("id, expires_at, consumed")
      .eq("token", token)
      .maybeSingle();

    if (error || !invite) {
      return NextResponse.json(
        { error: "Lien invalide" },
        { status: 404 }
      );
    }

    if (invite.consumed) {
      return NextResponse.json(
        { error: "Lien déjà utilisé" },
        { status: 410 }
      );
    }

    if (new Date(invite.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "Lien expiré" },
        { status: 410 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("verify-invite error:", e);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}