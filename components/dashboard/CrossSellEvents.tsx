"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Shop = { id: string; name: string };
type Event = { id: string; artist: string; city: string; venue: string; is_active: boolean };

export default function CrossSellEvents() {
    const [shops, setShops] = useState<Shop[]>([]);
    const [sourceId, setSourceId] = useState("");
    const [targetId, setTargetId] = useState("");
    const [events, setEvents] = useState<Event[]>([]);
    const [selected, setSelected] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    // Charger toutes les boutiques
    useEffect(() => {
        fetch("/api/shops")
            .then((r) => r.json())
            .then(setShops)
            .catch((e) => console.error("Erreur chargement shops", e));
    }, []);

    // Charger les événements d'une boutique source
    useEffect(() => {
        if (!sourceId) return;
        setLoading(true);
        fetch(`/api/events?shop_id=${sourceId}`)
            .then((r) => r.json())
            .then((d) => {
                const arr = Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [];
                setEvents(arr);
            })

            .catch((e) => console.error("Erreur chargement events", e))
            .finally(() => setLoading(false));
    }, [sourceId]);

    const toggleSelect = (id: string) => {
        setSelected((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const submitLink = async () => {
        if (!sourceId || !targetId || selected.length === 0)
            return setMessage("Veuillez choisir les boutiques et au moins un événement.");
        setLoading(true);
        try {
            const res = await fetch("/api/dashboard/cross-sell-link", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    source_shop_id: sourceId,
                    target_shop_id: targetId,
                    event_ids: selected,
                }),
            });
            const json = await res.json();
            if (!json.success) throw new Error(json.error);
            setMessage("✅ Liens de cross-sell créés !");
            setSelected([]);
        } catch (err: any) {
            setMessage(`❌ Erreur: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto p-6 bg-white rounded-xl shadow">
            <h1 className="text-2xl font-semibold mb-4">Cross-sell entre boutiques</h1>

            {/* Sélection des boutiques */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                    <Label>Boutique source</Label>
                    <select
                        value={sourceId}
                        onChange={(e) => setSourceId(e.target.value)}
                        className="w-full rounded-xl border p-2"
                    >
                        <option value="">Sélectionner...</option>
                        {shops.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <Label>Boutique destinataire</Label>
                    <select
                        value={targetId}
                        onChange={(e) => setTargetId(e.target.value)}
                        className="w-full rounded-xl border p-2"
                    >
                        <option value="">Sélectionner...</option>
                        {shops
                            .filter((s) => s.id !== sourceId)
                            .map((s) => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                    </select>
                </div>
            </div>

            {/* Liste des événements */}
            {loading && <p>Chargement...</p>}
            {sourceId && !loading && (
                <>
                    <h2 className="text-lg font-medium mb-2">
                        Événements de la boutique source
                    </h2>
                    {events.length === 0 ? (
                        <p>Aucun événement trouvé.</p>
                    ) : (
                        <div className="border rounded-xl divide-y">
                            {events.map((ev) => (
                                <label
                                    key={ev.id}
                                    className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer"
                                >
                                    <div>
                                        <div className="font-medium">{ev.artist}</div>
                                        <div className="text-sm text-gray-500">
                                            {ev.venue} — {ev.city}
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        checked={selected.includes(ev.id)}
                                        onChange={() => toggleSelect(ev.id)}
                                        className="accent-[#1261E1]"
                                    />
                                </label>
                            ))}
                        </div>
                    )}
                </>
            )}

            {/* Bouton */}
            <div className="mt-4 flex justify-end">
                <Button
                    onClick={submitLink}
                    disabled={loading}
                    className="bg-[#1261E1] text-white rounded-full"
                >
                    Créer le cross-sell
                </Button>
            </div>

            {message && <div className="mt-3 text-sm text-gray-700">{message}</div>}
        </div>
    );
}
