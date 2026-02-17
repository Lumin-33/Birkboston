// components/dashboard/meta-campaigns.tsx
'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/use-toast';

type Campaign = {
  id: string;
  name: string;
  status: 'ACTIVE' | 'PAUSED' | 'DELETED' | 'ARCHIVED';
  objective: string;
  daily_budget?: number;
  lifetime_budget?: number;
  created_time: string;
};

export function MetaCampaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  // Charger les campagnes
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/meta/campaigns');
        const data = await res.json();
        setCampaigns(data.data || []);
      } catch (e) {
        toast({
          title: 'Erreur',
          description: 'Impossible de charger les campagnes Meta',
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Mettre à jour une campagne
  const updateCampaign = async (campaignId: string, updates: any) => {
    try {
      const res = await fetch(`/api/meta/campaigns/${campaignId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!res.ok) throw new Error('Update failed');

      toast({ title: 'Campagne mise à jour !' });
      setEditingId(null);

      // Rafraîchir
      setCampaigns((prev) =>
        prev.map((c) =>
          c.id === campaignId ? { ...c, name: updates.name } : c
        )
      );
    } catch (e) {
      toast({
        title: 'Erreur',
        description: 'Impossible de mettre à jour la campagne',
        variant: 'destructive',
      });
    }
  };

  if (loading) return <div>Chargement...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Campagnes Meta</h2>

      <div className="grid gap-4">
        {campaigns.map((campaign) => (
          <div
            key={campaign.id}
            className="border rounded-lg p-4 space-y-2"
          >
            {editingId === campaign.id ? (
              <div className="flex gap-2">
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nom de la campagne"
                />
                <Button
                  onClick={() =>
                    updateCampaign(campaign.id, { name: editName })
                  }
                >
                  ✅ Valider
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setEditingId(null)}
                >
                  ❌ Annuler
                </Button>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold">{campaign.name}</h3>
                  <span
                    className={`px-2 py-1 rounded text-xs font-bold ${
                      campaign.status === 'ACTIVE'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {campaign.status}
                  </span>
                </div>

                <p className="text-sm text-gray-600">
                  Objectif : <strong>{campaign.objective}</strong>
                </p>

                {campaign.daily_budget && (
                  <p className="text-sm text-gray-600">
                    Budget quotidien : <strong>€{campaign.daily_budget / 100}</strong>
                  </p>
                )}

                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingId(campaign.id);
                      setEditName(campaign.name);
                    }}
                  >
                    ✏️ Éditer
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      updateCampaign(campaign.id, {
                        status:
                          campaign.status === 'ACTIVE'
                            ? 'PAUSED'
                            : 'ACTIVE',
                      })
                    }
                  >
                    {campaign.status === 'ACTIVE'
                      ? '⏸️ Pause'
                      : '▶️ Activer'}
                  </Button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}