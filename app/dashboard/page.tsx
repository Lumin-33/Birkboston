'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
import { VisitsChart } from '@/components/dashboard/visits-chart';
import { VercelStats } from '@/components/dashboard/vercel-stats';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AdminDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [locale, setLocale] = useState<string>("fr");
  const [projectId, setProjectId] = useState<string>("");
  const [vercelProjects, setVercelProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const router = useRouter();
  const supabase = createClientComponentClient();

  useEffect(() => {
    Promise.resolve(params).then((resolved) => {
      setLocale(resolved.locale || "fr");
    });
  }, [params]);

  useEffect(() => {
    if (!locale) return;

    const verifyAdmin = async () => {
      try {
        // Toujours appeler les routes internes sans baseUrl
        const res = await fetch(`/api/check-admin`, { cache: "no-store" });

        if (!res.ok) {
          console.warn("Not authorized");
          setAuthorized(false);
          router.replace(`/${locale}/login`);
          return;
        }

        setAuthorized(true);

      } catch (error) {
        console.error("verifyAdmin FAILED:", error);
        setAuthorized(false);
        router.replace(`/${locale}/login`);
      }
    };

    verifyAdmin();
  }, [locale, router]);

  // Charger les projets Vercel et définir un projectId par défaut
  useEffect(() => {
    if (!authorized) return;

    const loadProjects = async () => {
      try {
        setLoadingProjects(true);
        const res = await fetch("/api/vercel/projects", { cache: "no-store" });
        const data = await res.json();

        const projects = Array.isArray(data?.projects) ? data.projects : [];
        setVercelProjects(projects);

        // Définir un projectId par défaut si absent
        if (!projectId && projects.length > 0) {
          setProjectId(projects[0].id);
        }
      } catch (error) {
        console.error("Error loading Vercel projects:", error);
        setVercelProjects([]);
      } finally {
        setLoadingProjects(false);
      }
    };

    loadProjects();
  }, [authorized]);

  if (authorized === null) return <div>Chargement...</div>;
  if (!authorized) return null;

  return (
    <div className="p-4 space-y-6">
      <DashboardOverview onVercelProjectChange={(projectId) => {
        if (projectId) {
          console.log(`📡 Dashboard notified: Vercel projectId changed to ${projectId}`);
          setProjectId(projectId);
        }
      }} />
      
      {/* Sélecteur de projet Vercel - optionnel, laissé pour compatibilité */}
      {vercelProjects.length > 0 && (
        <div className="bg-white p-4 rounded-2xl shadow-md">
          <label className="text-sm font-semibold text-gray-700 block mb-2">
            Sélectionner manuellement un projet Vercel (optionnel)
          </label>
          <Select value={projectId} onValueChange={setProjectId} disabled={loadingProjects}>
            <SelectTrigger className="w-full md:w-64">
              <SelectValue placeholder="Choisir un projet..." />
            </SelectTrigger>
            <SelectContent>
              {vercelProjects.map((proj: any) => (
                <SelectItem key={proj.id} value={proj.id}>
                  {proj.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {vercelProjects.length === 0 && (
            <p className="text-xs text-amber-600 mt-2">
              Impossible de récupérer les projets Vercel. Vérifiez le token et l'équipe.
            </p>
          )}
        </div>
      )}

      {/* Statistiques Vercel */}
      {projectId && (
        <VercelStats projectId={projectId} />
      )}
      
      {/* Graphique des visites */}
      <VisitsChart projectId={projectId} />
    </div>
  );
}
