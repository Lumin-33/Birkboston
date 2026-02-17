import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();

  const TIKTOK_ACCESS_TOKEN = process.env.TIKTOK_ACCESS_TOKEN!;
  const PIXEL_ID = process.env.TIKTOK_PIXEL_ID!;
  const url = `https://business-api.tiktok.com/open_api/v1.3/event/track/`;

  const payload = {
    pixel_code: PIXEL_ID,
    event: body.event || "ViewContent", // par défaut
    timestamp: Date.now(),
    context: {
      user: body.user || {}, // email, phone, external_id, ip, user_agent
      page: {
        url: body.url,
        referrer: body.referrer || "",
      },
    },
    properties: body.properties || {}, // ex: content_id, value, currency, etc.
    test_event_code: body.test_event_code, // facultatif
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Access-Token": TIKTOK_ACCESS_TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  return NextResponse.json(json);
}
