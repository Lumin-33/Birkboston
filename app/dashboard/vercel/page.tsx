"use client";

import { useEffect, useMemo, useState } from "react";

type Deployment = any;
type VercelProject = {
    id: string;
    name: string;
    link?: {
        repo?: string;
        type?: string;
        org?: string;
        repoId?: number;
    };
    domains?: string[];
    sourceless?: boolean;
};

export default function VercelDashboardPage() {
    const [projects, setProjects] = useState<VercelProject[]>([]);
    const [projectId, setProjectId] = useState<string>("");
    const [deployments, setDeployments] = useState<Deployment[]>([]);
    const [loading, setLoading] = useState(true);
    const [deploying, setDeploying] = useState(false);

    const [selectedLogsId, setSelectedLogsId] = useState<string | null>(null);
    const [logs, setLogs] = useState<any[]>([]);
    const [branch, setBranch] = useState("main");

    /**
     * Chargement des projets
     */
    useEffect(() => {
        async function loadProjects() {
            const res = await fetch("/api/vercel/projects");
            const data = await res.json();

            const parsed: VercelProject[] = data.projects.map((p: any) => ({
                id: p.id,
                name: p.name,
                link: p.link,
                domains: p.targets?.production?.alias || [],
            }));

            setProjects(parsed);

            if (!projectId && parsed.length > 0) {
                setProjectId(parsed[0].id);
            }
        }

        loadProjects();
    }, []);

    const currentProject = useMemo(
        () => projects.find((p) => p.id === projectId) || null,
        [projects, projectId]
    );

    const isGitConnected = useMemo(() => {
        return (
            currentProject?.link?.type === "github" &&
            currentProject?.link?.repo &&
            currentProject?.link?.repoId &&
            !currentProject?.sourceless
        );
    }, [currentProject]);

    /**
     * Chargement des déploiements
     */
    async function loadDeployments() {
        if (!projectId || selectedLogsId) return;

        setLoading(true);

        try {
            const res = await fetch(`/api/vercel/deployments?projectId=${projectId}`);
            const data = await res.json();

            const deploymentsList = data.deployments || data.items || data || [];
            setDeployments(deploymentsList);
        } catch (e) {
            console.error("Erreur chargement deploys", e);
            setDeployments([]);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!projectId) return;

        loadDeployments();
        const interval = setInterval(() => {
            if (!selectedLogsId) loadDeployments();
        }, 60000);

        return () => clearInterval(interval);
    }, [projectId, selectedLogsId]);

    /**
     * Déploiement
     */
    async function triggerDeploy() {
        if (!currentProject) return;

        const repoId = currentProject?.link?.repoId;

        if (!repoId) {
            alert("GitHub n'est pas connecté au projet.");
            return;
        }

        const payload = {
            projectId,
            repoId: currentProject?.link?.repoId,
            name: currentProject?.name,     // <-- obligatoire maintenant
            branch: branch || "main",
        };


        console.log("🚀 Payload envoyé au backend :", payload);

        setDeploying(true);

        try {
            const res = await fetch("/api/vercel/deploy", {
                method: "POST",
                body: JSON.stringify(payload),
            });

            const json = await res.json();

            if (!res.ok) {
                console.error("❌ Erreur API Vercel :", json);
                alert("Erreur Vercel: " + json.error);
            } else {
                await loadDeployments();
            }
        } finally {
            setDeploying(false);
        }
    }

    /**
     * Logs d’un déploiement
     */
    async function viewLogs(id: string) {
        setSelectedLogsId(id);
        setLogs([]);

        const res = await fetch(`/api/vercel/logs/${id}`);
        const data = await res.json();

        let events: any[] = [];

        if (Array.isArray(data.events)) events = data.events;
        else if (Array.isArray(data.logs)) events = data.logs;
        else if (data.text) events = [data];
        else if (Array.isArray(data)) events = data;

        setLogs(events);
    }

    async function rollback(id: string) {
        if (!confirm("Confirmer le rollback ?")) return;
        await fetch("/api/vercel/rollback", {
            method: "POST",
            body: JSON.stringify({ deploymentId: id }),
        });
        if (!selectedLogsId) loadDeployments();
    }

    const formatState = (state: string) => {
        if (state === "READY") return "bg-green-100 text-green-700";
        if (state === "BUILDING") return "bg-yellow-100 text-yellow-700";
        return "bg-red-100 text-red-700";
    };

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap gap-4 items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Vercel Deploy Manager</h1>
                    <p className="text-sm text-gray-500">
                        Gestion des déploiements par projet
                    </p>
                </div>

                <div className="flex gap-3 items-center">
                    {/* Label + Select accessible */}
                    <label htmlFor="vercel-project" className="sr-only">
                        Sélectionner un projet Vercel
                    </label>

                    <select
                        id="vercel-project"
                        value={projectId}
                        onChange={(e) => {
                            setSelectedLogsId(null);
                            setProjectId(e.target.value);
                        }}
                        className="border px-3 py-2 rounded"
                    >
                        {projects.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.name} {p.domains?.[0] ? `(${p.domains[0]})` : ""}
                            </option>
                        ))}
                    </select>

                    {/* Branche */}
                    <input
                        placeholder="main"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="border px-3 py-2 rounded text-sm"
                    />

                    {/* Déployer */}
                    <button
                        onClick={triggerDeploy}
                        disabled={deploying || !isGitConnected}
                        className={
                            "px-4 py-2 rounded text-sm font-semibold " +
                            (!isGitConnected
                                ? "bg-gray-400 text-white cursor-not-allowed"
                                : "bg-emerald-600 text-white")
                        }
                    >
                        {!isGitConnected
                            ? "Connecter GitHub d'abord"
                            : deploying
                                ? "Déploiement…"
                                : "🚀 Déployer"}
                    </button>
                </div>
            </div>

            {/* Avertissement GitHub */}
            {!isGitConnected && (
                <div className="p-4 rounded bg-red-100 border border-red-300 text-red-700 space-y-3 text-sm">
                    <p className="font-semibold">⚠️ GitHub n’est pas connecté.</p>
                    <p>
                        Pour déployer automatiquement, connectez un repository GitHub au
                        projet Vercel.
                    </p>

                    <a
                        href="https://vercel.com/integrations/git"
                        target="_blank"
                        className="inline-block bg-gray-700 text-white px-3 py-2 rounded text-xs font-semibold hover:bg-gray-800"
                    >
                        🔐 Connecter GitHub à Vercel
                    </a>
                </div>
            )}

            {/* Liste des déploiements */}
            <div className="bg-white rounded-xl shadow border p-4">
                {loading ? (
                    <p>Chargement…</p>
                ) : deployments.length === 0 ? (
                    <p>Aucun déploiement trouvé pour ce projet.</p>
                ) : (
                    <div className="space-y-3">
                        {deployments.map((d: any) => {
                            const githubSha = d.meta?.githubCommitSha;
                            const githubRepo =
                                currentProject?.link?.repo || d.meta?.githubCommitRepo;

                            const githubUrl =
                                githubSha && githubRepo
                                    ? `https://github.com/${githubRepo}/commit/${githubSha}`
                                    : null;

                            return (
                                <div
                                    key={d.uid}
                                    className="flex items-center justify-between border rounded-lg px-4 py-3 hover:bg-slate-50 transition"
                                >
                                    <div className="space-y-1">
                                        <div className="flex gap-2 items-center">
                                            <span className="font-semibold text-sm">
                                                {d.meta?.githubCommitMessage ||
                                                    d.name ||
                                                    "Deployment"}
                                            </span>

                                            <span
                                                className={
                                                    "text-[10px] px-2 py-0.5 rounded-full uppercase font-bold " +
                                                    formatState(d.state)
                                                }
                                            >
                                                {d.state}
                                            </span>

                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                                                {d.target}
                                            </span>
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            {new Date(d.createdAt).toLocaleString()} • {d.url}
                                        </p>

                                        {githubUrl && (
                                            <a
                                                href={githubUrl}
                                                target="_blank"
                                                className="text-xs text-blue-600 underline"
                                            >
                                                Voir commit GitHub
                                            </a>
                                        )}
                                    </div>

                                    <div className="flex gap-3 items-center text-xs">
                                        <a
                                            href={`https://${d.url}`}
                                            target="_blank"
                                            className="underline text-blue-600"
                                        >
                                            Ouvrir
                                        </a>
                                        <button
                                            onClick={() => viewLogs(d.uid)}
                                            className="underline"
                                        >
                                            Logs
                                        </button>
                                        <button
                                            onClick={() => rollback(d.uid)}
                                            className="underline text-red-600"
                                        >
                                            Rollback
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Logs */}
            {selectedLogsId && (
                <div className="bg-black rounded-xl p-4 max-h-[380px] overflow-y-auto text-xs">
                    <div className="flex justify-between mb-2">
                        <span className="text-slate-200">
                            Logs déploiement {selectedLogsId}
                        </span>
                        <button
                            className="text-slate-400 text-[11px] underline"
                            onClick={() => setSelectedLogsId(null)}
                        >
                            Fermer
                        </button>
                    </div>

                    {logs.length === 0 ? (
                        <p className="text-slate-400">Chargement…</p>
                    ) : (
                        logs.map((l: any, i: number) => {
                            const text = l?.payload?.text || "";

                            const isError = /error|failed|exception|ERR|FAIL/i.test(text);
                            const isWarning = /warn|deprecated/i.test(text);

                            let color = "text-green-300";
                            if (isWarning) color = "text-yellow-300";
                            if (isError) color = "text-red-400";

                            return (
                                <pre key={i} className={`whitespace-pre-wrap ${color}`}>
                                    {text}
                                </pre>
                            );
                        })
                    )}
                </div>
            )}
        </div>
    );
}
