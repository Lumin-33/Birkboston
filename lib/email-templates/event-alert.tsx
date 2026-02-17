// lib/email-templates/event-alert.tsx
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
    ticketUrl = "https://www.ticketmaster.fr"
  } = data;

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
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 20px;
    }
    .email-container {
      max-width: 650px;
      margin: 0 auto;
      background: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 60px rgba(0,0,0,0.3);
    }
    .banner {
      width: 100%;
      height: auto;
      display: block;
    }
    .content {
      padding: 40px 30px;
    }
    .artist-section {
      display: flex;
      align-items: center;
      gap: 25px;
      margin-bottom: 30px;
      padding-bottom: 30px;
      border-bottom: 2px solid #f0f0f0;
    }
    .artist-image {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      object-fit: cover;
      border: 4px solid #667eea;
      box-shadow: 0 8px 20px rgba(102, 126, 234, 0.3);
    }
    .artist-info {
      flex: 1;
    }
    .artist-name {
      font-size: 32px;
      font-weight: 800;
      color: #1a1a1a;
      margin-bottom: 8px;
      letter-spacing: -0.5px;
    }
    .artist-bio {
      font-size: 15px;
      line-height: 1.7;
      color: #555;
      margin-top: 15px;
    }
    .alert-title {
      font-size: 24px;
      font-weight: 700;
      color: #667eea;
      margin-bottom: 20px;
      text-align: center;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .countdown-container {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      padding: 30px;
      border-radius: 12px;
      margin: 25px 0;
      text-align: center;
    }
    .countdown-label {
      color: #ffffff;
      font-size: 16px;
      margin-bottom: 15px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 2px;
    }
    .countdown {
      display: flex;
      justify-content: center;
      gap: 15px;
      flex-wrap: wrap;
    }
    .countdown-item {
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(10px);
      padding: 15px 20px;
      border-radius: 10px;
      min-width: 80px;
      border: 1px solid rgba(255, 255, 255, 0.3);
    }
    .countdown-value {
      font-size: 36px;
      font-weight: 800;
      color: #ffffff;
      display: block;
      text-shadow: 0 2px 10px rgba(0,0,0,0.2);
    }
    .countdown-unit {
      font-size: 12px;
      color: rgba(255, 255, 255, 0.9);
      text-transform: uppercase;
      margin-top: 5px;
      display: block;
      font-weight: 600;
    }
    .event-details {
      background: #f8f9ff;
      padding: 25px;
      border-radius: 12px;
      margin: 25px 0;
    }
    .detail-row {
      display: flex;
      align-items: center;
      margin-bottom: 15px;
      font-size: 16px;
    }
    .detail-row:last-child {
      margin-bottom: 0;
    }
    .detail-icon {
      width: 24px;
      margin-right: 12px;
      font-size: 20px;
    }
    .detail-label {
      font-weight: 600;
      color: #333;
      margin-right: 8px;
    }
    .detail-value {
      color: #667eea;
      font-weight: 700;
    }
    .cta-button {
      display: inline-block;
      background: linear-gradient(135deg, #13C49B 0%, #14A08B 100%);
      color: #ffffff;
      padding: 18px 45px;
      text-decoration: none;
      border-radius: 50px;
      font-size: 18px;
      font-weight: 700;
      margin: 25px auto;
      display: block;
      text-align: center;
      width: fit-content;
      box-shadow: 0 10px 30px rgba(19, 196, 155, 0.4);
      transition: all 0.3s ease;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .cta-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 15px 40px rgba(19, 196, 155, 0.5);
    }
    .footer {
      text-align: center;
      padding: 30px;
      background: #f8f9ff;
      color: #888;
      font-size: 13px;
      line-height: 1.6;
    }
    .footer a {
      color: #667eea;
      text-decoration: none;
      font-weight: 600;
    }
    @media (max-width: 600px) {
      .artist-section {
        flex-direction: column;
        text-align: center;
      }
      .content {
        padding: 25px 20px;
      }
      .countdown-item {
        min-width: 70px;
        padding: 12px 15px;
      }
      .countdown-value {
        font-size: 28px;
      }
    }
  </style>
  <script>
    function updateCountdown() {
      const eventDate = new Date("${eventDate}").getTime();
      const ticketDate = new Date("${ticketLaunchDate}").getTime();
      const now = new Date().getTime();
      
      const targetDate = now < ticketDate ? ticketDate : eventDate;
      const distance = targetDate - now;

      if (distance < 0) {
        document.getElementById("countdown-container").innerHTML = 
          '<div style="color: white; font-size: 24px; font-weight: 700;">🎉 L\'événement est en cours ! 🎉</div>';
        return;
      }

      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);

      document.getElementById("days").textContent = days.toString().padStart(2, '0');
      document.getElementById("hours").textContent = hours.toString().padStart(2, '0');
      document.getElementById("minutes").textContent = minutes.toString().padStart(2, '0');
      document.getElementById("seconds").textContent = seconds.toString().padStart(2, '0');
    }

    // Update every second
    setInterval(updateCountdown, 1000);
    updateCountdown();
  </script>
</head>
<body>
  <div class="email-container">
    <!-- Banner -->
    <img src="${bannerUrl}" alt="Event Banner" class="banner" />
    
    <!-- Content -->
    <div class="content">
      <!-- Artist Section -->
      <div class="artist-section">
        <img src="${artistImageUrl}" alt="${artistName}" class="artist-image" />
        <div class="artist-info">
          <h1 class="artist-name">${artistName}</h1>
        </div>
      </div>

      <div class="artist-bio">${artistBio}</div>

      <!-- Alert Title -->
      <h2 class="alert-title">⚡ Alerte Événement ⚡</h2>

      <!-- Countdown -->
      <div class="countdown-container" id="countdown-container">
        <div class="countdown-label">
          ${new Date(ticketLaunchDate).getTime() > Date.now() 
            ? '🎫 Mise en vente des billets dans :' 
            : '🎸 Début de l\'événement dans :'}
        </div>
        <div class="countdown">
          <div class="countdown-item">
            <span class="countdown-value" id="days">00</span>
            <span class="countdown-unit">Jours</span>
          </div>
          <div class="countdown-item">
            <span class="countdown-value" id="hours">00</span>
            <span class="countdown-unit">Heures</span>
          </div>
          <div class="countdown-item">
            <span class="countdown-value" id="minutes">00</span>
            <span class="countdown-unit">Minutes</span>
          </div>
          <div class="countdown-item">
            <span class="countdown-value" id="seconds">00</span>
            <span class="countdown-unit">Secondes</span>
          </div>
        </div>
      </div>

      <!-- Event Details -->
      <div class="event-details">
        <div class="detail-row">
          <span class="detail-icon">📅</span>
          <span class="detail-label">Date de l'événement :</span>
          <span class="detail-value">${new Date(eventDate).toLocaleDateString('fr-FR', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-icon">🎫</span>
          <span class="detail-label">Mise en vente :</span>
          <span class="detail-value">${new Date(ticketLaunchDate).toLocaleDateString('fr-FR', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}</span>
        </div>
        <div class="detail-row">
          <span class="detail-icon">📍</span>
          <span class="detail-label">Lieu :</span>
          <span class="detail-value">${eventLocation}</span>
        </div>
      </div>

      <!-- CTA Button -->
      <a href="${ticketUrl}" class="cta-button">
        🎟️ Réserver mes billets
      </a>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>Vous recevez cet email car vous êtes inscrit à nos alertes événements.</p>
      <p style="margin-top: 10px;">
        <a href="{{unsubscribe_url}}">Se désinscrire</a> | 
        <a href="{{preferences_url}}">Gérer mes préférences</a>
      </p>
      <p style="margin-top: 15px; color: #aaa; font-size: 12px;">
        © ${new Date().getFullYear()} Lumin33. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();
}

// Version texte simple pour les clients qui n'affichent pas le HTML
export function generateEventAlertText(data: EventAlertData): string {
  const {
    artistName,
    artistBio,
    eventDate,
    ticketLaunchDate,
    eventLocation = "Stade de France, Paris",
    ticketUrl = "https://www.ticketmaster.fr"
  } = data;

  return `
⚡ ALERTE ÉVÉNEMENT ⚡

${artistName}

${artistBio}

📅 Date de l'événement : ${new Date(eventDate).toLocaleDateString('fr-FR', { 
  weekday: 'long', 
  year: 'numeric', 
  month: 'long', 
  day: 'numeric' 
})}

🎫 Mise en vente des billets : ${new Date(ticketLaunchDate).toLocaleDateString('fr-FR', { 
  weekday: 'long', 
  year: 'numeric', 
  month: 'long', 
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit'
})}

📍 Lieu : ${eventLocation}

🎟️ Réserver mes billets : ${ticketUrl}

---
Vous recevez cet email car vous êtes inscrit à nos alertes événements.
Pour vous désinscrire, visitez : {{unsubscribe_url}}

© ${new Date().getFullYear()} Lumin33. Tous droits réservés.
  `.trim();
}
