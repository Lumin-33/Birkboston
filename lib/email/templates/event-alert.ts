// lib/email/templates/event-alert.ts

export interface EventAlertData {
  artistName: string;
  artistBio: string;
  eventDate: string; // ISO date
  ticketLaunchDate: string; // ISO date
  bannerUrl: string;
  artistImageUrl: string;
  eventLocation?: string;
  ticketUrl?: string;
}

export function generateEventAlertHTML(data: EventAlertData): string {
  const {
    artistName,
    artistBio,
    eventDate,
    ticketLaunchDate,
    bannerUrl,
    artistImageUrl,
    eventLocation = "Stade de France, Paris",
    ticketUrl = "https://www.goarenapass.fr"
  } = data;

  // === Countdown (server-side, email-safe) ===
  const now = new Date();
  const ticketDate = new Date(ticketLaunchDate);
  const eventDateObj = new Date(eventDate);
  const targetDate = now < ticketDate ? ticketDate : eventDateObj;
  const distance = targetDate.getTime() - now.getTime();

  const days = Math.max(0, Math.floor(distance / (1000 * 60 * 60 * 24)));
  const hours = Math.max(0, Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
  const minutes = Math.max(0, Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)));

  const countdownLabel =
    now < ticketDate
      ? "Mise en vente des billets dans :"
      : "🎸 Début de l'événement dans :";

  // === Absolute URLs (email compatibility) + Fallbacks ===
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "http://localhost:3001";

  // Default/fallback URLs pour les images
  const DEFAULT_ARTIST_IMAGE = "https://www.acces-concert.fr/uploads/events/artist-1768401508180-Bruno-mars.jpeg";
  const DEFAULT_BANNER_IMAGE = "https://www.acces-concert.fr/uploads/events/banner-1768398240834-banner-bruno.png";

  // Use fallback if URL is empty or invalid
  const finalBannerUrl = bannerUrl && bannerUrl.trim()
    ? (bannerUrl.startsWith("http") ? bannerUrl : `${baseUrl}${bannerUrl}`)
    : DEFAULT_BANNER_IMAGE;

  const finalArtistImageUrl = artistImageUrl && artistImageUrl.trim()
    ? (artistImageUrl.startsWith("http") ? artistImageUrl : `${baseUrl}${artistImageUrl}`)
    : DEFAULT_ARTIST_IMAGE;

  return `
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Événement à venir - ${artistName}</title>

<style>
  * { 
    margin: 0; 
    padding: 0; 
    box-sizing: border-box; 
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    background-color: #0a0a0a;
    padding: 20px;
    margin: 0;
  }

  .email-container {
    max-width: 600px;
    margin: 0 auto;
    background: transparent;
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
    position: relative;
    z-index: 1;
  }

  .banner {
    width: 100%;
    height: auto;
    display: block;
    object-fit: cover;
  }

  /* ================= COUNTDOWN ================= */
  .countdown-container {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    padding: 40px 20px;
    text-align: center;
    display: flex;
    flex-direction: column-reverse;
    justify-content: center;
    align-items: center;
  }

  .countdown-label {
    color: #ffffff;
    font-size: 18px;
    font-weight: 700;
    margin-bottom: 24px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    line-height: 1.4;
  }

  .countdown-wrapper {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 16px;
    max-width: 100%;
    width: 100%;
  }

  .countdown-cell {
    background: rgba(255, 255, 255, 0.2);
    border: 2px solid rgba(255, 255, 255, 0.4);
    border-radius: 16px;
    padding: 20px 16px;
    text-align: center;
    flex: 0 1 auto;
    min-width: 100px;
    max-width: 140px;
    backdrop-filter: blur(10px);
  }

  .countdown-value {
    font-size: 48px;
    font-weight: 900;
    color: #ffffff;
    display: block;
    line-height: 1;
    text-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }

  .countdown-unit {
    margin-top: 10px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.95);
    display: block;
  }

  /* ================= CONTENT ================= */
  .content {
    padding: 50px 40px;
    background: #1a1a1a;
  }

  .artist-section {
    text-align: center;
    padding-bottom: 40px;
    margin-bottom: 40px;
    border-bottom: 2px solid #333;
  }

  .artist-image {
    width: 140px;
    height: 140px;
    border-radius: 50%;
    object-fit: cover;
    border: 5px solid #667eea;
    box-shadow: 0 10px 30px rgba(102, 126, 234, 0.3);
    margin: 0 auto 24px;
    display: block;
  }

  .artist-name {
    font-size: 36px;
    font-weight: 900;
    color: #ffffff;
    margin: 0 0 20px 0;
    line-height: 1.2;
  }

  .artist-bio {
    font-size: 16px;
    line-height: 1.8;
    color: #cccccc;
    max-width: 520px;
    margin: 0 auto;
    text-align: center;
  }

  .alert-title {
    margin: 40px 0 30px;
    text-align: center;
    font-size: 26px;
    font-weight: 900;
    color: #13C49B;
    letter-spacing: 1px;
    text-transform: uppercase;
  }

  .event-details {
    background: #2a2a2a;
    padding: 32px;
    border-radius: 16px;
    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
  }

  .detail-row {
    display: flex;
    align-items: flex-start;
    margin-bottom: 20px;
    font-size: 16px;
  }

  .detail-row:last-child {
    margin-bottom: 0;
  }

  .detail-icon {
    font-size: 24px;
    margin-right: 16px;
    flex-shrink: 0;
    width: 32px;
    text-align: center;
  }

  .detail-content {
    flex: 1;
    min-width: 0;
  }

  .detail-label {
    font-weight: 600;
    color: #999;
    display: block;
    margin-bottom: 4px;
    font-size: 14px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .detail-value {
    font-weight: 700;
    color: #13C49B;
    display: block;
    font-size: 16px;
    word-wrap: break-word;
  }

  .cta-button {
    display: block;
    width: 100%;
    max-width: 350px;
    margin: 40px auto 0;
    padding: 20px 40px;
    background: linear-gradient(135deg, #13C49B 0%, #14A08B 100%);
    color: #ffffff;
    text-decoration: none;
    border-radius: 50px;
    font-size: 18px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 1px;
    box-shadow: 0 10px 30px rgba(19, 196, 155, 0.4);
    text-align: center;
    transition: transform 0.2s;
  }

  .footer {
    background: #1a1a1a;
    padding: 40px 30px;
    text-align: center;
    font-size: 14px;
    color: #888;
    line-height: 1.6;
  }

  .footer p {
    margin: 0 0 10px 0;
  }

  .footer a {
    color: #13C49B;
    font-weight: 600;
    text-decoration: none;
  }

  /* ================= MOBILE ================= */
  @media only screen and (max-width: 600px) {
    body { 
      padding: 10px; 
    }
    
    .email-container {
      border-radius: 16px;
    }
    
    .content { 
      padding: 35px 25px; 
    }

    .artist-image {
      width: 120px;
      height: 120px;
      border-width: 4px;
    }

    .artist-name {
      font-size: 28px;
    }

    .artist-bio {
      font-size: 15px;
      line-height: 1.7;
    }

    .countdown-container {
      padding: 30px 15px;
    }

    .countdown-label {
      font-size: 15px;
      margin-bottom: 20px;
    }

    .countdown-wrapper {
      gap: 10px;
    }

    .countdown-cell {
      padding: 16px 10px;
      border-radius: 12px;
    }

    .countdown-value {
      font-size: 36px;
    }

    .countdown-unit {
      font-size: 11px;
      margin-top: 8px;
    }

    .alert-title {
      font-size: 22px;
      margin: 30px 0 25px;
    }

    .event-details {
      padding: 24px 20px;
    }

    .detail-row {
      margin-bottom: 18px;
      font-size: 15px;
    }

    .detail-icon {
      font-size: 22px;
      width: 28px;
      margin-right: 12px;
    }

    .detail-label {
      font-size: 13px;
    }

    .detail-value {
      font-size: 15px;
    }

    .cta-button {
      width: 100%;
      max-width: 100%;
      font-size: 16px;
      padding: 18px 30px;
      margin-top: 30px;
    }

    .footer {
      padding: 30px 20px;
      font-size: 13px;
    }
  }

  @media only screen and (max-width: 400px) {
    .artist-name {
      font-size: 24px;
    }

    .countdown-value {
      font-size: 30px;
    }

    .countdown-unit {
      font-size: 10px;
    }

    .countdown-cell {
      padding: 14px 8px;
    }
  }
</style>
</head>

<body>
  <div class="email-container">

    <!-- BANNER -->
    <img src="${finalBannerUrl}" alt="Event banner" class="banner">

    <!-- COUNTDOWN -->
    <div class="countdown-container">
      <div class="countdown-label">${countdownLabel}</div>

      <!-- Countdown dynamique via CountdownMail -->
      <div style="text-align: center; padding: 10px 0;">
        <img src="https://i.countdownmail.com/4rpdld.gif"
             style="width: 100% !important; max-width: 500px; height: auto; display: block; margin: 0 auto; border-radius: 12px;" 
             border="0" 
             alt="countdownmail.com">
      </div>
    </div>

    <!-- CONTENT -->
    <div class="content">
      <div class="artist-section">
        <img src="${finalArtistImageUrl}" alt="${artistName}" class="artist-image">
        <h1 class="artist-name">${artistName}</h1>
        <div class="artist-bio">${artistBio}</div>
      </div>

      <h2 class="alert-title">Alerte Événement</h2>

      <div class="event-details">
        <div class="detail-row">
          <span class="detail-icon">📅</span>
          <div class="detail-content">
            <span class="detail-label">Date de l'événement</span>
            <span class="detail-value">
              ${new Date(eventDate).toLocaleDateString("fr-FR", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric"
              })}
            </span>
          </div>
        </div>

        <div class="detail-row">
          <div class="detail-content">
            <span class="detail-label">Mise en vente</span>
            <span class="detail-value">
              ${new Date(ticketLaunchDate).toLocaleDateString("fr-FR", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              })}
            </span>
          </div>
        </div>

        <div class="detail-row">
          <span class="detail-icon">📍</span>
          <div class="detail-content">
            <span class="detail-label">Lieu</span>
            <span class="detail-value">${eventLocation}</span>
          </div>
        </div>
      </div>

      <a href="${ticketUrl}" class="cta-button">
        Réserver mes billets
      </a>
    </div>

    <!-- FOOTER -->
    <div class="footer">
      <p>Vous recevez cet email car vous êtes inscrit à nos alertes événements.</p>
      <p>
        <a href="{{unsubscribe_url}}">Se désinscrire</a> | 
        <a href="{{preferences_url}}">Gérer mes préférences</a>
      </p>
      <p style="margin-top: 16px; font-size: 12px; color: #aaa;">
        © ${new Date().getFullYear()} GoArenaPass. Tous droits réservés.
      </p>
    </div>

  </div>
</body>
</html>
`.trim();
}

// ================= TEXT VERSION =================
export function generateEventAlertText(data: EventAlertData): string {
  const {
    artistName,
    artistBio,
    eventDate,
    ticketLaunchDate,
    eventLocation = "Stade de France, Paris",
    ticketUrl = "https://www.goarenapass.fr"
  } = data;

  return ` 
  ALERTE ÉVÉNEMENT

${artistName}

${artistBio}

📅 Date de l'événement :
${new Date(eventDate).toLocaleDateString("fr-FR", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric"
})}

🎫 Mise en vente :
${new Date(ticketLaunchDate).toLocaleDateString("fr-FR", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit"
})}

📍 Lieu : ${eventLocation}

🎟️ Réserver mes billets :
${ticketUrl}

---
Vous recevez cet email car vous êtes inscrit à nos alertes événements.
© ${new Date().getFullYear()} GoArenaPass.
`.trim();
}