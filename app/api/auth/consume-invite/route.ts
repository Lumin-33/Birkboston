// app/api/auth/consume-invite/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();

    if (!token || !password || password.length < 8) {
      return NextResponse.json(
        { error: "Données invalides" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();

    // 1️⃣ Récupérer l’invitation
    const { data: invite, error } = await supabase
      .from("collaborator_invites")
      .select("*")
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

    // 2️⃣ Créer l’utilisateur Supabase
    const { data: created, error: createErr } =
      await supabase.auth.admin.createUser({
        email: invite.email,
        password,
        email_confirm: true,
      });

    if (createErr || !created.user) {
      return NextResponse.json(
        { error: createErr?.message || "Création utilisateur échouée" },
        { status: 500 }
      );
    }

    const userId = created.user.id;

    // 3️⃣ Assigner rôle admin/collaborateur
    await supabase.from("admins").insert({
      user_id: userId,
      role: invite.role, // "admin" | "collaborateur"
    });

    // 4️⃣ (OPTIONNEL) assigner boutiques ici
    // await supabase.from("shop_users").insert(...)

    // 5️⃣ Marquer l’invite comme consommée
    await supabase
      .from("collaborator_invites")
      .update({
        consumed: true,
        consumed_at: new Date().toISOString(),
      })
      .eq("id", invite.id);

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("consume-invite error:", e);
    return NextResponse.json(
      { error: "Erreur serveur" },
      { status: 500 }
    );
  }
}