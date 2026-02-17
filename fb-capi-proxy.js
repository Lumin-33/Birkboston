require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const bizSdk = require('facebook-nodejs-business-sdk');
const { FacebookAdsApi, EventRequest, ServerEvent, UserData, CustomData } = bizSdk;
const crypto = require('crypto');

const app = express();
app.use(bodyParser.json());

FacebookAdsApi.init(process.env.FB_ACCESS_TOKEN);

// --- UTILS ---
function safeStr(val) {
  if (typeof val === "string") return val;
  if (typeof val === "number") return String(val);
  if (Array.isArray(val)) return val.length ? String(val[0]) : undefined;
  if (typeof val === "boolean") return val ? "1" : "0";
  return undefined;
}
function hash(value) {
  const str = safeStr(value);
  return str
    ? crypto.createHash("sha256").update(str.trim().toLowerCase()).digest("hex")
    : undefined;
}

// --- ROUTE ---
app.post('/fb-capi-proxy', async (req, res) => {
  try {
    // 🟩 1. Récupère les params attendus (event_name, user_data, custom_data)
    const {
      eventName,
      event_id,
      eventTime,
      email, phone,
      ip, ua,
      value, currency = "EUR", orderId,
      content_category, content_name, content_type = "product",
      content_ids, num_items,
      event_source_url,
      action_source,
      // contents // <-- Sauf si tu veux le tableau complet d’objets (optionnel)
    } = req.body;

    // 🟩 2. Génère user_data hashé
    const user_data = new UserData()
      .setEmails(email ? [hash(email)] : [])
      .setPhones(phone ? [hash(phone)] : [])
      .setClientIpAddress(ip)
      .setClientUserAgent(ua);

    // 🟩 3. custom_data “flat” (cf. doc Facebook)
    const custom_data = new CustomData()
      .setCurrency(currency)
      .setValue(value)
      .setOrderId(orderId)
      .setContentCategory(content_category)
      .setContentType(content_type)
      .setContentName(content_name)
      .setContentIds(Array.isArray(content_ids) && content_ids.length === 1 ? content_ids[0] : content_ids)
      .setNumItems(num_items ? String(num_items) : undefined)
      .setContents(null); // Pour reproduire à la lettre le flux vu en test

    // 🟩 4. Event principal
    const server_event = new ServerEvent()
      .setEventName(eventName)
      .setEventTime(eventTime ?? Math.floor(Date.now() / 1000))
      .setEventId(event_id)
      .setUserData(user_data)
      .setCustomData(custom_data)
      .setActionSource(action_source || "website")
      .setEventSourceUrl(event_source_url);

    // 🟩 5. Build payload final au format CAPI “data”: [{…}]
    const payload = { data: [server_event] };

    // 🟩 6. Envoi vers Facebook CAPI
    const eventRequest = new EventRequest(
      process.env.FB_ACCESS_TOKEN,
      process.env.FB_PIXEL_ID
    ).setEvents([server_event]);

    const response = await eventRequest.execute();
    console.log("[FB CAPI PROXY] Facebook CAPI RESPONSE:", JSON.stringify(response, null, 2));
    return res.json({ success: true, response });
  } catch (e) {
    console.error("[FB CAPI PROXY] ERROR:", e);
    return res.status(500).json({ error: e.message });
  }
});

app.listen(3010, () => console.log("FB CAPI Proxy running on :3010"));
