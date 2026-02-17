/* eslint-disable @typescript-eslint/no-explicit-any */
// app/api/admin/invite-user/route.ts

import { NextResponse } from "next/server";
import type { Database } from "@/types/supabase.types";

import { createAdminClient } from "@/lib/supabase/service-client";
import { getRouteSupabaseClient } from "@/lib/supabase/route";

import { sendTransactionalEmail } from "@/lib/email/notification";
import { renderInviteCollaboratorEmail } from "@/lib/email/templates/invite-collaborator";

const LUMIN_URL = process.env.NEXT_PUBLIC_LUMIN_URL!;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body?.email || "").trim().toLowerCase();

    const role: "admin" | "collaborateur" =
      body?.role === "admin" ? "admin" : "collaborateur";

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email requis" },
        { status: 400 }
      );
    }

    // ─────────────────────────────────────────
    // 0) Auth user (cookie-based)
    // ─────────────────────────────────────────
    const supabase = await getRouteSupabaseClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr) throw authErr;
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Non authentifié" },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // ─────────────────────────────────────────
    // 1) Vérification admin global
    // ─────────────────────────────────────────
    const { data: adminRow, error: adminErr } = await admin
      .from("admins")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminErr) throw adminErr;

    const adminRole = adminRow?.role ?? null;
    const isGlobalAdmin = adminRole === "admin" || adminRole === "super_admin";

    if (!isGlobalAdmin) {
      return NextResponse.json(
        { success: false, error: "Accès refusé" },
        { status: 403 }
      );
    }

    // ─────────────────────────────────────────
    // 2) Nettoyage anciennes invitations
    // ─────────────────────────────────────────
    await admin
      .from("collaborator_invites" as any)
      .delete()
      .eq("email", email)
      .neq("consumed", true);

    // ─────────────────────────────────────────
    // 3) 🔑 GÉNÉRATION DU VRAI LIEN SUPABASE
    // ─────────────────────────────────────────
    const redirectTo = `${LUMIN_URL}/dashboard/login/set-password`;

    const { data: linkData, error: linkErr } =
      await admin.auth.admin.generateLink({
        type: "invite",
        email,
        options: {
          redirectTo,
        },
      });

    if (linkErr || !linkData?.properties?.action_link) {
      throw linkErr || new Error("Impossible de générer le lien d’invitation");
    }

    const inviteUrl = linkData.properties.action_link;

    // ─────────────────────────────────────────
    // 4) Sauvegarde INVITE (audit / tracking)
    // ─────────────────────────────────────────
    await admin.from("collaborator_invites" as any).insert({
      email,
      role,
      invited_by: user.id,
      consumed: false,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      provider: "supabase",
    });

    // ─────────────────────────────────────────
    // 5) EMAIL
    // ─────────────────────────────────────────
    const html = renderInviteCollaboratorEmail({
      email,
      inviteUrl, // ✅ VRAI LIEN SUPABASE
      role,
    });

    await sendTransactionalEmail({
      to: email,
      subject: "🎉 Invitation LUMIN33 — Créez votre mot de passe",
      html,
      shopSlug: "dashboard", // force admin@lumin33.fr
    });

    return NextResponse.json({ success: true });
  } catch (e: any) {
    console.error("invite-user error:", e);
    return NextResponse.json(
      { success: false, error: e?.message ?? "Erreur serveur" },
      { status: 500 }
    );
  }
}