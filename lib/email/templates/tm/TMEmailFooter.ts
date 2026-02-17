// lib/email/templates/tm/TMEmailFooter.ts


export function TMEmailFooter(publicUrl: string) {
  const u = (path = "") => `${publicUrl.replace(/\/+$/, "")}${path ? `/${path.replace(/^\/+/, "")}` : ""}`;

  return `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
    <tr>
      <td style="background:#121820;border-radius:8px;color:#cbd5e1;padding:20px 24px;">
        <!-- Features (2x2) -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="50%" valign="top" style="font-size:14px;line-height:1.45;padding:6px 8px 6px 0;">
              <div style="font-weight:700;color:#e2e8f0;">Aide / FAQ / Contact</div>
              <div style="color:#94a3b8;">Des réponses immédiates en ligne</div>
            </td>
            <td width="50%" valign="top" style="font-size:14px;line-height:1.45;padding:6px 0 6px 8px;">
              <div style="font-weight:700;color:#e2e8f0;">Retrait en magasin</div>
              <div style="color:#94a3b8;">+1600 points de vente en France</div>
            </td>
          </tr>
          <tr>
            <td width="50%" valign="top" style="font-size:14px;line-height:1.45;padding:6px 8px 6px 0;">
              <div style="font-weight:700;color:#e2e8f0;">Choix sur plan 3D</div>
              <div style="color:#94a3b8;">Réservez la place qui vous convient</div>
            </td>
            <td width="50%" valign="top" style="font-size:14px;line-height:1.45;padding:6px 0 6px 8px;">
              <div style="font-weight:700;color:#e2e8f0;">Assurance annulation</div>
              <div style="color:#94a3b8;">Réservez en toute sérénité</div>
            </td>
          </tr>
        </table>
        <!-- Mentions -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border-top:1px solid #1f2937;">
          <tr>
            <td style="font-size:12px;color:#94a3b8;padding-top:12px;line-height:1.5;">
              © ${new Date().getFullYear()} acces-concert . Tous droits réservés —
              <a href="${u("fr/freshmode/faq")}" style="color:#cbd5e1;text-decoration:none;">CGV</a> ·
              <a href="${u("fr/freshmode/faq")}" style="color:#cbd5e1;text-decoration:none;">Confidentialité</a> ·
              <a href="${u("fr/freshmode/faq")}" style="color:#cbd5e1;text-decoration:none;">Contact</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  `.trim();
}
