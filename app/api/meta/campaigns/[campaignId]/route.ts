// app/api/meta/campaigns/[campaignId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { callMetaApi } from '@/lib/meta/marketing-api';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { campaignId: string } }
) {
  try {
    const body = await req.json();
    const campaignId = params.campaignId;

    // ✅ Valider les champs autoriseés
    const allowedFields = ['name', 'status', 'daily_budget', 'lifetime_budget'];
    const updates: Record<string, any> = {};

    for (const [key, value] of Object.entries(body)) {
      if (allowedFields.includes(key)) {
        updates[key] = value;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'Aucun champ valide à mettre à jour' },
        { status: 400 }
      );
    }

    // Appeler l'API Meta
    const result = await callMetaApi(`/${campaignId}`, {
      method: 'PATCH',
      body: updates,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}