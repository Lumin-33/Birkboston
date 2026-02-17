// app/api/meta/creatives/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { callMetaApi } from '@/lib/meta/marketing-api';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const adAccountId = searchParams.get('account_id');

    if (!adAccountId) {
      return NextResponse.json(
        { error: 'account_id required' },
        { status: 400 }
      );
    }

    // Récupérer les créatifs avec images et vidéos
    const creatives = await callMetaApi(
      `/${adAccountId}/adcreatives?fields=id,name,object_story_spec,image_url,video_data,status`
    );

    return NextResponse.json(creatives);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}