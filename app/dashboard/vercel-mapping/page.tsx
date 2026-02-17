// app/dashboard/vercel-mapping/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, Loader } from 'lucide-react';

interface Shop {
  id: string;
  name: string;
  vercel_project_id: string | null;
}

interface VercelProject {
  id: string;
  name: string;
}

export default function VercelMappingPage() {
  const [shops, setShops] = useState<Shop[]>([]);
  const [vercelProjects, setVercelProjects] = useState<VercelProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mappings, setMappings] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setMessage(null);
      console.log('🔍 Fetching vercel-shops-mapping...');
      
      const res = await fetch('/api/dashboard/vercel-shops-mapping', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });
      
      console.log('📊 Response status:', res.status);
      const data = await res.json();
      console.log('📦 Response data:', data);
      
      if (!res.ok) {
        console.error('❌ API Error:', data);
        setMessage({ type: 'error', text: `Erreur ${res.status}: ${data.error || 'Impossible de charger les données'}` });
        setLoading(false);
        return;
      }

      console.log('✅ Data loaded successfully');
      setShops(data.shops || []);
      setVercelProjects(data.vercelProjects || []);

      // Pré-remplir les mappings actuels
      const currentMappings: Record<string, string> = {};
      data.shops?.forEach((shop: Shop) => {
        if (shop.vercel_project_id) {
          currentMappings[shop.id] = shop.vercel_project_id;
        }
      });
      setMappings(currentMappings);
      setLoading(false);
    } catch (error) {
      console.error('❌ Fetch Error:', error);
      console.error('❌ Error stack:', error instanceof Error ? error.stack : 'N/A');
      setMessage({ type: 'error', text: `Erreur lors du chargement: ${error instanceof Error ? error.message : 'Erreur inconnue'}` });
      setLoading(false);
    }
  };

  const handleMapping = (shopId: string, projectId: string) => {
    setMappings((prev) => ({
      ...prev,
      [shopId]: projectId,
    }));
  };

  const saveMapping = async (shopId: string) => {
    const projectId = mappings[shopId];
    if (!projectId) {
      setMessage({ type: 'error', text: 'Sélectionnez un projet Vercel' });
      return;
    }

    try {
      setSaving(true);
      const res = await fetch('/api/dashboard/vercel-shops-mapping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId, vercelProjectId: projectId }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de la sauvegarde' });
        return;
      }

      // Mettre à jour la boutique dans la liste
      setShops((prev) =>
        prev.map((shop) =>
          shop.id === shopId ? { ...shop, vercel_project_id: projectId } : shop
        )
      );

      setMessage({ type: 'success', text: 'Mapping sauvegardé avec succès!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Erreur:', error);
      setMessage({ type: 'error', text: 'Erreur lors de la sauvegarde' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="text-center space-y-4">
          <Loader className="h-8 w-8 animate-spin mx-auto" />
          <p className="mt-4">Chargement des données...</p>
          <p className="text-sm text-muted-foreground">Vérifiez la console du navigateur (F12) pour voir les logs détaillés</p>
        </div>
        {message && (
          <div className={`mt-6 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success' 
              ? 'bg-green-50 border border-green-200 text-green-800' 
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}>
            {message.type === 'success' ? (
              <CheckCircle className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
            {message.text}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Mapping Vercel ↔ Boutiques</h1>
        <p className="text-muted-foreground mt-2">
          Associez chaque boutique à son projet Vercel pour suivre les statistiques correctes
        </p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' 
            ? 'bg-green-50 border border-green-200 text-green-800' 
            : 'bg-red-50 border border-red-200 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="h-5 w-5" />
          ) : (
            <AlertCircle className="h-5 w-5" />
          )}
          {message.text}
        </div>
      )}

      <div className="grid gap-4">
        {shops.map((shop) => {
          const currentProjectId = mappings[shop.id] || shop.vercel_project_id || '';
          const currentProject = vercelProjects.find((p) => p.id === currentProjectId);

          return (
            <Card key={shop.id}>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{shop.name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Projet Vercel</label>
                  <Select value={currentProjectId} onValueChange={(value) => handleMapping(shop.id, value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionnez un projet Vercel" />
                    </SelectTrigger>
                    <SelectContent>
                      {vercelProjects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name} ({project.id})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {currentProjectId && (
                  <div className="text-sm text-muted-foreground">
                    {currentProject ? (
                      <div className="flex items-center gap-2 text-green-700">
                        <CheckCircle className="h-4 w-4" />
                        Mappé avec: <strong>{currentProject.name}</strong>
                      </div>
                    ) : (
                      <div className="text-gray-600">ID du projet: {currentProjectId}</div>
                    )}
                  </div>
                )}

                <Button
                  onClick={() => saveMapping(shop.id)}
                  disabled={saving || !currentProjectId}
                  className="w-full"
                >
                  {saving ? 'Sauvegarde...' : 'Sauvegarder le mapping'}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {shops.length === 0 && (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            Aucune boutique trouvée. Créez d'abord une boutique dans les paramètres.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
