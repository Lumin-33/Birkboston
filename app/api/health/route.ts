// app/api/health/route.ts
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const centralUrl = process.env.GOARENAPASS_API_URL || 'http://localhost:3001';
    
    console.log('[HEALTH CHECK] Testing connection to:', centralUrl);

    // Test simple pour voir si l'API centrale est accessible
    const response = await fetch(`${centralUrl}/api/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });

    console.log('[HEALTH CHECK] Central API response status:', response.status);

    if (response.ok) {
      const data = await response.json();
      return NextResponse.json({
        status: 'ok',
        centralApiUrl: centralUrl,
        centralApiStatus: response.status,
        centralApiResponse: data,
      });
    } else {
      return NextResponse.json({
        status: 'error',
        centralApiUrl: centralUrl,
        centralApiStatus: response.status,
        error: `Central API returned ${response.status}`,
      }, { status: 503 });
    }
  } catch (err: any) {
    console.error('[HEALTH CHECK] Error:', err?.message);
    return NextResponse.json({
      status: 'error',
      error: err?.message || 'Failed to connect to central API',
      cause: err?.cause?.message,
    }, { status: 503 });
  }
}
