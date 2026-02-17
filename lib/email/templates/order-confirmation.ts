// lib/email/templates/order-confirmation.ts

export function generateOrderConfirmationEmail({
  firstName,
  orderId,
  shopName,
  shopDomain,
  locale = 'fr',
  products = [],
  whatsapp = "https://wa.me/33751158448",
}: {
  firstName: string;
  orderId: string;
  shopName: string;
  shopDomain: string;
  locale?: string;
  products?: any[];
  whatsapp?: string;
}) {
  const orderUrl = `https://${shopDomain}/${locale}/merci?order=${orderId}`;
  const logoUrl = `https://${shopDomain}/logo.png`;
  const fashionUrl = `https://${shopDomain}/images/gucci-women.png`;

  return `
    <table align="center" width="100%" cellpadding="0" cellspacing="0" style="background:#fff;max-width:520px;margin:0 auto;border-radius:18px;overflow:hidden;box-shadow:0 2px 16px #0001;">
      <tr>
        <td align="center" style="padding:32px 0 8px 0;background:#fff;">
          <img src="${logoUrl}" width="128" alt="${shopName}" style="display:block;margin:0 auto 10px auto;" />
        </td>
      </tr>
      <tr>
        <td>
          <img src="${fashionUrl}" alt="" width="100%" style="max-height:110px;object-fit:cover;width:100%;display:block;" />
        </td>
      </tr>
      <tr>
        <td style="padding:30px 26px 18px 26px;">
          <h1 style="margin:0;font-size:24px;font-weight:800;color:#000;line-height:1.23;letter-spacing:.2px;">
            Merci <span style="color:#c7a463;">${firstName || ""}</span> 🎉<br>
            <span style="font-weight:600;color:#c7a463;">Commande #${orderId} confirmée !</span>
          </h1>
          <div style="color:#444;font-size:16px;margin:22px 0 22px 0;">
            Toute l’équipe <b>${shopName}</b> vous remercie pour votre confiance.<br>
            Vous recevrez un email avec votre suivi colis dès expédition.<br>
            <span style="font-size:15px;">Pour consulter votre commande à tout moment :</span>
          </div>
          <div style="text-align:center;margin:32px 0 36px 0;">
            <a href="${orderUrl}" style="display:inline-block;padding:13px 40px;border-radius:32px;background:linear-gradient(90deg,#c7a463 0,#ffefc6 100%);color:#000;font-size:15.5px;font-weight:800;text-decoration:none;box-shadow:0 2px 10px #c7a46355;">
              📦 Suivre ma commande
            </a>
          </div>
          ${
            products.length
              ? `
          <div style="margin:18px 0 30px 0;">
            <b style="color:#222;">Résumé de commande :</b>
            ${products
              .map((prod: any) => {
                const imageUrl =
                  prod.image_url_snapshot || prod.image || prod.image_url || "/placeholder.jpg";
                return `
                  <div style="display:flex;align-items:center;margin-bottom:8px;">
                    <img src="${imageUrl}" width="44" style="border-radius:8px;margin-right:8px;border:1.5px solid #eee;" />
                    <div>
                      <span style="font-weight:600;color:#222;">${prod.name}</span>
                      <span style="font-size:13px;color:#c7a463;"> x${prod.quantity}</span>
                      <div style="font-size:12.5px;color:#666;">${(Number(prod.price)/100).toFixed(2)} €</div>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>
          `
              : ""
          }
          <div style="margin:30px 0 0 0;padding:16px 0 0 0;border-top:1px solid #ececec;color:#8a8a8a;font-size:14px;">
            <b style="color:#c7a463;">Pourquoi choisir ${shopName} ?</b>
            <ul style="padding:0 0 0 18px;margin:10px 0 0 0;">
              <li>LIVRAISON GRATUITE INTERNATIONALE 2-8J</li>
              <li>PAIEMENT 100% SÉCURISÉ & SUPPORT RÉACTIF</li>
              <li>GARANTIE SATISFAIT OU REMBOURSÉ 14J</li>
              <li>+80 000 clients satisfaits</li>
            </ul>
          </div>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding:20px 12px 26px 12px;color:#a2a2a2;font-size:13px;">
          <div style="margin-bottom:13px;">
            <a href="${whatsapp}" style="color:#c7a463;text-decoration:none;font-weight:700;">
              Besoin d’aide ? Contactez-nous sur WhatsApp
            </a>
          </div>
          <div style="margin-top:8px;">
            © ${new Date().getFullYear()} ${shopName}. Service premium – Sacs de luxe.
          </div>
        </td>
      </tr>
    </table>
  `;
}
