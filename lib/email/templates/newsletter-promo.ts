//lib/email/templates/newsletter-promo.ts
export function generateNewsletterPromoEmail({
  firstName = "",
  shopName = "Freshmode",
  shopDomain = "freshmode.fr",
  whatsapp = "https://wa.me/33751158448",
}: {
  firstName?: string;
  shopName?: string;
  shopDomain?: string;
  whatsapp?: string;
}) {
  const logoUrl = `https://${shopDomain}/logo.png`;
  const currentYear = new Date().getFullYear();

  // SVG optimisé, base64 : Pattern luxury gold adapté aux emails
  const goldPattern =
    "url('data:image/svg+xml,%3Csvg width=\\'16\\' height=\\'20\\' viewBox=\\'0 0 16 20\\' xmlns=\\'http://www.w3.org/2000/svg\\'%3E%3Cg fill=\\'%23bfa46f\\' fill-opacity=\\'0.18\\' fill-rule=\\'evenodd\\'%3E%3Cpath d=\\'M8 0v20L0 10M16 0v10L8 0M16 10v10H8\\'/%3E%3C/g%3E%3C/svg%3E')";

  return `
  <table align="center" width="100%" cellpadding="0" cellspacing="0"
    style="
      background-color: #f5f3ec;
      background-image: ${goldPattern};
      background-size: 32px 40px;
      background-repeat: repeat;
      max-width:520px;
      margin:0 auto;
      border-radius:22px;
      overflow:hidden;
      box-shadow:0 2px 24px #0002;
    ">
    <tr>
      <td align="center" style="padding:38px 0 12px 0;">
        <img src="${logoUrl}" width="188" alt="${shopName}" style="display:block;margin:0 auto 10px auto;" />
      </td>
    </tr>
    <tr>
      <td style="padding:32px 26px 0 26px;">
        <div style="font-size:18px;font-weight:700;letter-spacing:.5px;color:#c7a463;margin-bottom:14px;text-align:center;">
          ✨ INVITATION PRIVÉE ✨
        </div>
        <h1 style="margin:0;font-size:24px;font-weight:900;color:#000;line-height:1.23;letter-spacing:.2px;text-align:center;">
          ${firstName ? `Hello <span style="color:#c7a463;">${firstName}</span> !<br>` : ""}
          <span style="font-weight:700;color:#c7a463;">-70% sur les plus beaux sacs de luxe</span>
        </h1>
        <div style="color:#222;font-size:16.5px;margin:18px 0 22px 0;line-height:1.5;text-align:center;">
          La magie opère chez <b>${shopName}</b> :<br>
          <b>Sacs authentiques de grandes maisons <span style="color:#c7a463;">Louis Vuitton</span>, <span style="color:#c7a463;">Gucci</span>, <span style="color:#c7a463;">Balenciaga</span>, <span style="color:#c7a463;">Dior</span>, <span style="color:#c7a463;">Jacquemus</span>, <span style="color:#c7a463;">Miu Miu</span>…</b>
          <br>en stock et à prix irrésistibles <b>jusqu’au 19 juillet seulement</b>.
        </div>
        <div style="background:linear-gradient(90deg,#fffbe7 0,#ffefc6 100%);border-radius:14px;padding:18px 20px;margin:0 0 16px 0;text-align:center;font-size:15.5px;color:#6d5734;font-weight:600;box-shadow:0 2px 8px #f5d47e33;">
          Toutes nos pièces sont <b>100% authentiques</b>, vérifiées, et en quantités ultra limitées.<br>
          <span style="color:#c7a463;">Ne rate pas l’occasion : c’est la dernière démarque !</span>
        </div>
        <div style="text-align:center;margin:34px 0 36px 0;">
          <a href="https://${shopDomain}" style="display:inline-block;padding:17px 46px;border-radius:32px;background:linear-gradient(90deg,#c7a463 0,#ffefc6 100%);color:#000;font-size:17px;font-weight:900;text-decoration:none;box-shadow:0 2px 10px #c7a46344;letter-spacing:.5px;">
            👜 Découvrir la sélection maintenant
          </a>
        </div>
        <div style="font-size:14px;color:#888;text-align:center;margin-top:12px;">
          🕒 Offre valable jusqu’au <b>19 juillet</b> ou épuisement des stocks.<br>
          <span style="font-size:13px;color:#b5a271;">Besoin d’un conseil ? Nous sommes à votre écoute.</span>
        </div>
      </td>
    </tr>
    <tr>
      <td align="center" style="padding:22px 12px 22px 12px;color:#a2a2a2;font-size:13px;">
        <div style="margin-bottom:13px;">
          <a href="${whatsapp}" style="color:#c7a463;text-decoration:none;font-weight:700;">
            💬 Besoin d’aide ? Contactez-nous sur WhatsApp
          </a>
        </div>
        <div style="margin-bottom:16px;">
          <a href="https://www.instagram.com/bestsh0wroom/profilecard/?igsh=MWZyZ3VmMXF1bThsYw==" 
            style="display:inline-block;padding:11px 36px;border-radius:32px;background:linear-gradient(90deg,#ffefc6 0,#c7a463 100%);color:#000;font-size:15px;font-weight:800;text-decoration:none;box-shadow:0 2px 10px #c7a46355;letter-spacing:0.2px;" 
            target="_blank">
            <span style="font-size:17px;vertical-align:-2px;margin-right:6px;">📸</span>
            Suivre la magie sur Instagram
          </a>
        </div>
        <div style="margin-top:8px;color:#b9a87d;font-size:12px;">
          © ${currentYear} ${shopName} – Sacs de luxe authentiques. <br>
          <span style="color:#c7a463;">Louis Vuitton, Gucci, Balenciaga, Dior, Jacquemus, Miu Miu…</span>
        </div>
      </td>
    </tr>
  </table>
  `;
}
