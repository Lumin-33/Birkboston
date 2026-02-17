export async function sendTikTokEvent({
  event,
  properties,
  user,
  url,
  referrer,
}: {
  event: string;
  properties: Record<string, any>;
  user?: Record<string, any>;
  url: string;
  referrer?: string;
}) {
  try {
    await fetch("/api/tiktok-event", {
      method: "POST",
      body: JSON.stringify({ event, properties, user, url, referrer }),
    });
  } catch (err) {
    console.error("Erreur TikTok CAPI", err);
  }
}
