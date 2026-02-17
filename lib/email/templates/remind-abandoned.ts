// lib/email/templates/remind-abandoned.ts
import { escape } from "lodash-es";
// import the actual BRAND config object, not the type/symbol
import { BRAND } from "../../config/brand";


/**
 * Rendu du mail de relance panier abandonné — version harmonisée avec le mail de confirmation
 * - Compatible multi-événements
 * - Boutons "Voir l'événement" vers chaque page événement
 * - Styles inline pour compatibilité mail
 */
export function renderAbandonedEticketReminderEmail(opts: {
  publicUrl: string;
  locale?: "fr" | "en" | "es" | "de" | "it";
  supportUrl?: string;
  brandSecondaryColor?: string;
  customerName?: string;
  previewText?: string; // if omitted, will be localized by locale
  restoreUrl?: string;
  restoreCtaText?: string; // if omitted, will be localized by locale
  items: {
    eventName: string;
    date?: string;
    venue?: string;
    imageUrl?: string;
    priceEach?: string;
    link?: string;
  }[];
}) {
  const messages = {
    fr: {
      preview: "Votre sélection vous attend encore 🎟️",
      greeting: "Bonjour",
      dearCustomer: "Cher client",
      ticketsLabel: "Billets",
      date: "Date",
      venue: "Lieu",
      price: "Prix",
      viewEvent: "Voir l’événement",
      restoreCta: "Reprendre ma commande",
      // Court préfixe; la phrase complète avec lien FAQ est assemblée plus bas
      helpHtml:
        "Une question sur votre commande&nbsp;?",
      badgeLabel: "Relance",
      footerSuffix: "Tous droits réservés.",
      noItems: "Aucun événement sélectionné.",
    },
    en: {
      preview: "Your selection is still waiting 🎟️",
      greeting: "Hello",
      dearCustomer: "Dear customer",
      ticketsLabel: "Tickets",
      date: "Date",
      venue: "Venue",
      price: "Price",
      viewEvent: "View event",
      restoreCta: "Resume my order",
      helpHtml:
        "Have a question about your order?",
      badgeLabel: "Reminder",
      footerSuffix: "All rights reserved.",
      noItems: "No event selected.",
    },
    es: {
      preview: "Tu selección aún te espera 🎟️",
      greeting: "Hola",
      dearCustomer: "Estimado cliente",
      ticketsLabel: "Entradas",
      date: "Fecha",
      venue: "Lugar",
      price: "Precio",
      viewEvent: "Ver evento",
      restoreCta: "Reanudar mi pedido",
      helpHtml:
        "¿Tienes preguntas sobre tu pedido?",
      badgeLabel: "Recordatorio",
      footerSuffix: "Todos los derechos reservados.",
      noItems: "Ningún evento seleccionado.",
    },
    de: {
      preview: "Ihre Auswahl wartet noch 🎟️",
      greeting: "Hallo",
      dearCustomer: "Sehr geehrter Kunde",
      ticketsLabel: "Tickets",
      date: "Datum",
      venue: "Ort",
      price: "Preis",
      viewEvent: "Event ansehen",
      restoreCta: "Bestellung fortsetzen",
      helpHtml: "Eine Frage zu Ihrer Bestellung?",
      badgeLabel: "Erinnerung",
      footerSuffix: "Alle Rechte vorbehalten.",
      noItems: "Kein Event ausgewählt.",
    },
    it: {
      preview: "La tua selezione ti sta ancora aspettando 🎟️",
      greeting: "Ciao",
      dearCustomer: "Gentile cliente",
      ticketsLabel: "Biglietti",
      date: "Data",
      venue: "Luogo",
      price: "Prezzo",
      viewEvent: "Vedi evento",
      restoreCta: "Riprendi il mio ordine",
      helpHtml: "Domande sul tuo ordine?",
      badgeLabel: "Promemoria",
      footerSuffix: "Tutti i diritti riservati.",
      noItems: "Nessun evento selezionato.",
    },
  } as const;
  const {
    publicUrl,
    locale = "fr",
    supportUrl,
    brandSecondaryColor,
    customerName,
    previewText,
    restoreUrl,
    items = [],
    restoreCtaText,
  } = opts;
  const t = messages[locale] || messages.fr;
  const finalSupportUrl = supportUrl || `${publicUrl}/${locale}/faq`;
  const finalCustomerName = customerName || t.dearCustomer;
  const finalPreview = previewText || t.preview;
  const finalRestoreCta = restoreCtaText || t.restoreCta;

  // Resolve a fully qualified logo URL for email clients (prefer dedicated emailLogoUrl)
  const logoUrl = (() => {
    const cand = (BRAND.emailLogoUrl || BRAND.logoUrl || BRAND.logoPath || "").trim();
    if (/^https?:\/\//i.test(cand)) return cand;
    if (cand.startsWith("/")) return `https://www.acces-concert.fr${cand}`;
    if (cand) return `https://www.acces-concert.fr/${cand}`;
    return "https://www.acces-concert.fr/logo-acces-concert.svg";
  })();
  const ctaColor = brandSecondaryColor || BRAND.secondaryColor || "#059669";

  const eventsHtml =
    items.length > 0
      ? items
          .map((item) => {
            const imageHtml = item.imageUrl
              ? `<img src="${escape(item.imageUrl)}" alt="${escape(item.eventName)}"
                      width="560" class="img-resp" style="display:block;border-radius:12px;border:1px solid #e2e8f0;max-width:100%;height:auto;"/>`
              : "";
            const buttonHtml = item.link
              ? `<a href="${escape(item.link)}" class="btn"
                    style="display:inline-block;padding:12px 18px;border-radius:12px;background:${escape(ctaColor)};color:#fff;text-decoration:none;font-weight:700;font-size:14px;">
                   ${escape(t.viewEvent)}
                 </a>`
              : "";

            const detailsBox = `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td style="padding:12px 14px;">
                    <div style="font-size:14px;color:#334155;line-height:1.7;">
                      ${item.date ? `<div><b>${escape(t.date)} :</b> ${escape(item.date)}</div>` : ""}
                      ${item.venue ? `<div><b>${escape(t.venue)} :</b> ${escape(item.venue)}</div>` : ""}
                      ${item.priceEach ? `<div><b>${escape(t.price)} :</b> ${escape(item.priceEach)}</div>` : ""}
                    </div>
                  </td>
                </tr>
              </table>`;

            return `
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;border:1px solid #e2e8f0;border-radius:12px;">
          <tr>
            <td align="center" style="padding:12px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
              <div style="font-weight:700;color:#0f172a;font-size:15px;text-align:center;"> ${escape(t.ticketsLabel)} ${escape(item.eventName)}</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px;">
              ${imageHtml ? `<div style="text-align:center;">${imageHtml}</div>` : ""}
              ${detailsBox}
              ${buttonHtml ? `<div style="margin-top:14px;text-align:center;">${buttonHtml}</div>` : ""}
            </td>
          </tr>
        </table>`;
          })
          .join("\n")
      : `<p style="color:#334155;text-align:center;">${escape(t.noItems)}</p>`;

  return `<!DOCTYPE html>
<html lang="${escape(locale)}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width">
  <title>${escape(finalPreview)}</title>
    <style>
      @media only screen and (max-width: 480px) {
        .wrapper { padding:16px 12px !important; }
        .container { width:100% !important; }
        .stack { display:block !important; width:100% !important; }
        .center { text-align:center !important; }
        .btn { display:block !important; width:100% !important; text-align:center !important; }
        .img-resp { width:100% !important; height:auto !important; max-width:100% !important; }
      }
      .break { word-break: break-word !important; }
      img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; }
    </style>
  </head>
  <body style="margin:0;background:#f6faf9;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6faf9;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="container"
                 style="max-width:720px;background:#ffffff;border-radius:14px;border:1px solid #e6f4f1;overflow:hidden;">
            <tr>
              <td class="wrapper" style="padding:22px 20px 20px 20px;">
                <!-- En-tête -->
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="vertical-align:middle;">
          <img src="${logoUrl}" alt="AccesConcert" height="40"
            style="display:block;opacity:.96;max-width:180px;height:auto;">
                    </td>
                    <td align="right" style="vertical-align:middle;">
                      <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fff7ed; color:#b45309;font-weight:700;font-size:12px;">${escape(t.badgeLabel)}</span>
                    </td>
                  </tr>
                </table>

                <!-- Titre + intro -->
                <h1 style="margin:16px 0 8px;font-size:22px;line-height:1.3;color:#0f172a;text-align:center;">
                  ${escape(finalPreview)}
                </h1>
                <p class="break" style="margin:0 0 14px;color:#334155;font-size:15px;line-height:1.7;text-align:center;">
                  ${escape(t.greeting)} ${escape(finalCustomerName)},<br>
                  ${locale === 'fr'
                    ? `Vous avez commencé une commande sur <b>${escape(BRAND.name || "acces-concert")}</b> mais ne l’avez pas encore finalisée.<br>Vos billets sont toujours disponibles pour les événements ci-dessous&nbsp;🎫`
                    : locale === 'en'
                    ? `You started an order on <b>${escape(BRAND.name || "acces-concert")}</b> but haven’t completed it yet.<br>Your tickets are still available for the events below 🎫`
                    : locale === 'es'
                    ? `Has iniciado un pedido en <b>${escape(BRAND.name || "acces-concert")}</b> pero aún no lo has finalizado.<br>Tus entradas siguen disponibles para los eventos abajo 🎫`
                    : locale === 'de'
                    ? `Sie haben eine Bestellung auf <b>${escape(BRAND.name || "acces-concert")}</b> begonnen, aber noch nicht abgeschlossen.<br>Ihre Tickets sind weiterhin für die untenstehenden Events verfügbar 🎫`
                    : `Hai iniziato un ordine su <b>${escape(BRAND.name || "acces-concert")}</b> ma non l’hai ancora completato.<br>I tuoi biglietti sono ancora disponibili per gli eventi qui sotto 🎫`}
                </p>

                ${eventsHtml}

                ${restoreUrl ? `
                <div style="margin-top:18px;text-align:center;">
                  <a href="${escape(restoreUrl)}"
                     style="display:inline-block;padding:14px 20px;border-radius:12px;background:#0ea5e9;color:#fff;
                            text-decoration:none;font-weight:800;font-size:15px;">
                    ${escape(finalRestoreCta)}
                  </a>
                </div>
                ` : ''}

                <!-- Bloc rappel / aide -->
                <div style="margin-top:20px;padding:12px 14px;border-radius:12px;background:#f8fffd;
                            border:1px solid #d9f7ed;color:#0f766e;font-size:14px;line-height:1.7;">
                  <span class="break">
                    ${locale === 'en'
                      ? `${escape(t.helpHtml)} Check the <a href="${escape(finalSupportUrl)}" style="color:#0f766e;text-decoration:underline;">FAQ</a> or contact our support.`
                      : locale === 'es'
                      ? `${escape(t.helpHtml)} Consulta las <a href="${escape(finalSupportUrl)}" style="color:#0f766e;text-decoration:underline;">FAQ</a> o contacta con nuestro soporte.`
                      : locale === 'de'
                      ? `${escape(t.helpHtml)} Sehen Sie die <a href="${escape(finalSupportUrl)}" style="color:#0f766e;text-decoration:underline;">FAQ</a> ein oder kontaktieren Sie unseren Support.`
                      : locale === 'it'
                      ? `${escape(t.helpHtml)} Consulta le <a href="${escape(finalSupportUrl)}" style="color:#0f766e;text-decoration:underline;">FAQ</a> o contatta il nostro supporto.`
                      : `${escape(t.helpHtml)} Consultez la <a href="${escape(finalSupportUrl)}" style="color:#0f766e;text-decoration:underline;">FAQ</a> ou contactez notre support.`}
                  </span>
                </div>

                <!-- Footer -->
                <p style="margin:16px 0 0;color:#64748b;font-size:12px;line-height:1.7;text-align:center;">
                  © ${new Date().getFullYear()} ${escape(BRAND.name || "acces-concert")} — ${escape(t.footerSuffix)}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
