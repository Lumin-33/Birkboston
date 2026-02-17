// Lumin33-v2/lib/goarena-api.ts
const API_BASE = process.env.GOARENA_API_URL || process.env.GOARENAPASS_API_URL;
const API_KEY = process.env.GOARENA_API_KEY || process.env.GOARENAPASS_API_KEY;

if (!API_BASE) {
  console.warn("[goarena-api] GOARENA_API_URL or GOARENAPASS_API_URL is not defined");
}
if (!API_KEY) {
  console.warn("[goarena-api] GOARENA_API_KEY or GOARENAPASS_API_KEY is not defined");
}

export async function callCentralApi(
  path: string,
  reqInit: RequestInit & { body?: any }
) {
  if (!API_BASE || !API_KEY) {
    console.warn("[goarena-api] Skipping callCentralApi because of missing credentials");
    return { status: 503, body: { ok: false, error: "Central API not configured" } };
  }

  const url = `${API_BASE}${path}`;

  try {
    const res = await fetch(url, {
      ...reqInit,
      headers: {
        ...(reqInit.headers || {}),
        "x-api-key": API_KEY,
      },
    });

    const text = await res.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = text;
    }

    return { status: res.status, body: json };
  } catch (err: any) {
    console.error(`[goarena-api] fetch failed for ${url}:`, err.message);
    return {
      status: 503,
      body: { ok: false, error: "Central API unreachable", detail: err.message }
    };
  }
}
