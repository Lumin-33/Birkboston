/* eslint-disable @typescript-eslint/no-explicit-any */
// lib/email/templates/invite-collaborator.ts
import { randomUUID } from "crypto";
import { getServerSupabaseClient } from "@/lib/supabase/server-client";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase.types";

type Props = {
  email: string;
  role: "admin" | "collaborateur";
  /** uuid de l'invitant; si absent on met un uuid neutre pour éviter une erreur DB */
  invitedBy?: string | null;
};

export async function createCollaboratorInvite({ email, role, invitedBy }: Props) {
  const _sb = await getServerSupabaseClient();
  const supabase = _sb as unknown as SupabaseClient<Database>;

  // Génère un token unique
  const token = randomUUID();

  // Date d’expiration : 48h
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 48);

  // Payload typé souplement (évite 'never' si la table n'est pas strictement mappée)
  const payload: Partial<Database["public"]["Tables"]["collaborator_invites"]["Insert"]> & {
    // champs tolérés même si non présents dans les types locaux
    [k: string]: any;
  } = {
    email,
    role,
    token,
    // valeurs courantes côté schéma
    invited_by: invitedBy ?? "00000000-0000-0000-0000-000000000000",
    consumed: false,
    expires_at: expiresAt.toISOString(),
  };

  // Cast "as any" au point d'appel pour neutraliser l’overload insert<never>
  const { error } = await (supabase as any)
    .from("collaborator_invites" as any)
    .insert(payload as any);

  if (error) {
    throw new Error(`Erreur insertion invitation: ${error.message}`);
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_LUMIN_URL ||
    "http://localhost:3001";

  // URL de création de mot de passe
  const inviteUrl = `${baseUrl}/auth/set-password?token=${token}`;

  // Retourne le HTML de l'email
  return renderInviteCollaboratorEmail({
    email,
    inviteUrl,
    role,
  });
}

export function renderInviteCollaboratorEmail({
  email,
  inviteUrl,
  role,
}: {
  email: string;
  inviteUrl: string;
  role: string;
}) {
  return `
  <div style="font-family:Inter,Arial,sans-serif;background:#f6faf9;padding:24px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e6f4f1">
      <tr>
        <td style="padding:24px 24px 8px;">
          <img src="${process.env.NEXT_PUBLIC_SITE_URL || ""}/images/logo-lumin.svg" alt="LUMIN33" width="96" height="96" style="display:block;opacity:.9" />
          <h1 style="margin:12px 0 0;font-size:20px;color:#0f766e;">Bienvenue sur le Dashboard LUMIN33</h1>
          <p style="margin:6px 0 0;color:#334155;font-size:14px">Bonjour,</p>
          <p style="margin:8px 0 0;color:#334155;font-size:14px;line-height:1.5">
            Vous avez été invité(e) sur le tableau de bord LUMIN33 en tant que <b>${role}</b>.
            Cliquez sur le bouton ci-dessous pour <b>créer votre mot de passe</b> et activer votre compte.
          </p>
          <div style="margin:20px 0 24px;">
            <a href="${inviteUrl}"
               style="display:inline-block;background:#00c292;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:600">
              Créer mon mot de passe
            </a>
          </div>
          <p style="margin:0;color:#64748b;font-size:12px">
            Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br/>
            <span style="word-break:break-all;color:#0f766e">${inviteUrl}</span>
          </p>
          <hr style="border:none;border-top:1px solid #e6f4f1;margin:24px 0" />
          <p style="margin:0;color:#94a3b8;font-size:12px">
            Cet e-mail est destiné à ${email}. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message.
          </p>
        </td>
      </tr>
    </table>
    <p style="text-align:center;color:#94a3b8;font-size:12px;margin-top:12px;">© ${new Date().getFullYear()} LUMIN33 — Tous droits réservés.</p>
  </div>`;
}
