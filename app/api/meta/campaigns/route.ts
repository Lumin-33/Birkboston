// app/api/meta/campaigns/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { callMetaApi } from '@/lib/meta/marketing-api';

export async function GET(req: NextRequest) {
  try {
    const businessAccountId = process.env.META_BUSINESS_ACCOUNT_ID;
    
    // Récupérer les campagnes actives
    const campaigns = await callMetaApi(
      `/${businessAccountId}/campaigns?fields=id,name,status,objective,daily_budget,lifetime_budget,created_time,updated_time`
    );

    return NextResponse.json(campaigns);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}