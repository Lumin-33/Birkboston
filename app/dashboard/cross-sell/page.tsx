// app/dashboard/cross-sell/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type Shop = { id: string; name: string };
type Event = { id: string; artist: string; city?: string; venue?: string; is_active?: boolean };
type Product = { id: string; name: string; type?: string; price?: number };
type CrossSellItem = (Event | Product) & { __type: 'event' | 'product' };

export default function CrossSellPage() {
    const { locale } = useParams() as { locale: string };

    const [shops, setShops] = useState<Shop[]>([]);
    const [sourceId, setSourceId] = useState("");
    const [targetId, setTargetId] = useState("");
    const [itemType, setItemType] = useState<'event' | 'product'>('event'); // ✅ NOUVEAU
    const [items, setItems] = useState<CrossSellItem[]>([]);
    const [selected, setSelected] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState<string | null>(null);

    // Charger boutiques
    useEffect(() => {
        (async () => {
            try {
                const r = await fetch("/api/shops", { cache: "no-store" });
                const d = await r.json();
                setShops(Array.isArray(d) ? d : d?.data || []);
            } catch (e) {
                setMsg("❌ Impossible de charger les boutiques");
            }
        })();
    }, []);

    // Charger les items (événements OU produits) quand source ou type change
    useEffect(() => {
        if (!sourceId) {
            setItems([]);
            setSelected([]);
            return;
        }
        setLoading(true);
        setMsg(null);

        // ✅ Charger selon le type sélectionné
        let url = "";
        if (itemType === 'event') {
            url = `/api/events?shop_id=${encodeURIComponent(sourceId)}`;
        } else {
            url = `/api/products?shop_id=${encodeURIComponent(sourceId)}`;
        }

        fetch(url, { cache: "no-store" })
            .then((r) => r.json())
            .then((d) => {
                const arr = Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [];
                const typedItems = arr.map((item: any) => ({
                    ...item,
                    __type: itemType,
                })) as CrossSellItem[];
                setItems(typedItems);
            })
            .catch(() => setMsg(`❌ Impossible de charger les ${itemType === 'event' ? 'événements' : 'produits'}`))
            .finally(() => setLoading(false));
    }, [sourceId, itemType]); // ✅ Aussi quand itemType change

    const toggle = (id: string) =>
        setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

    const submit = async () => {
        setMsg(null);
        if (!sourceId || !targetId || selected.length === 0) {
            setMsg("Veuillez sélectionner une source, une cible et au moins un élément.");
            return;
        }
        if (sourceId === targetId) {
            setMsg("La boutique source et la boutique destinataire doivent être différentes.");
            return;
        }

        setLoading(true);
        try {
            const r = await fetch("/api/dashboard/cross-sell-link", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    source_shop_id: sourceId,
                    target_shop_id: targetId,
                    item_type: itemType, // ✅ NOUVEAU
                    [itemType === 'event' ? 'event_ids' : 'product_ids']: selected, // ✅ Flexible
                }),
            });
            const j = await r.json();
            if (!j.success) throw new Error(j.error || "Erreur API");
            setMsg(`✅ Cross-sell créé (${selected.length} ${itemType === 'event' ? 'événement' : 'produit'}${selected.length > 1 ? "s" : ""})`);
            setSelected([]);
        } catch (e: any) {
            setMsg(`❌ ${e?.message || "Erreur inconnue"}`);
        } finally {
            setLoading(false);
        }
    };

    const sourceName = useMemo(() => shops.find((s) => s.id === sourceId)?.name || "—", [shops, sourceId]);
    const targetName = useMemo(() => shops.find((s) => s.id === targetId)?.name || "—", [shops, targetId]);

    return (
        <div className="mx-auto w-full max-w-5xl p-6">
            <h1 className="text-2xl font-semibold mb-2">Cross-sell entre boutiques</h1>
            <p className="text-gray-600 mb-6">
                Sélectionnez une <b>boutique source</b> et une <b>boutique destinataire</b>, puis cochez les éléments à
                partager. Les liens de cross-sell permettront d'afficher les éléments sélectionnés dans la boutique cible.
            </p>

            {/* Sélecteur type d'élément */}
            <div className="mb-6">
                <label className="text-sm font-medium block mb-2">Type d'éléments à partager</label>
                <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="radio"
                            name="itemType"
                            value="event"
                            checked={itemType === 'event'}
                            onChange={(e) => setItemType(e.target.value as 'event' | 'product')}
                            className="accent-indigo-600"
                        />
                        <span className="text-sm">Événements</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input
                            type="radio"
                            name="itemType"
                            value="product"
                            checked={itemType === 'product'}
                            onChange={(e) => setItemType(e.target.value as 'event' | 'product')}
                            className="accent-indigo-600"
                        />
                        <span className="text-sm">Produits</span>
                    </label>
                </div>
            </div>

            {/* Sélecteurs boutiques */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="space-y-1">
                    <label className="text-sm font-medium">Boutique source</label>
                    <select
                        id="source-shop"
                        aria-label="Sélectionner la boutique source"
                        value={sourceId}
                        onChange={(e) => setSourceId(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2"
                    >
                        <option value="">Sélectionner…</option>
                        {shops.map((s) => (
                            <option key={s.id} value={s.id}>
                                {s.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="space-y-1">
                    <label className="text-sm font-medium">Boutique destinataire</label>
                    <select
                        id="target-shop"
                        aria-label="Sélectionner la boutique destinataire"
                        value={targetId}
                        onChange={(e) => setTargetId(e.target.value)}
                        className="w-full rounded-lg border px-3 py-2"
                    >
                        <option value="">Sélectionner…</option>
                        {shops
                            .filter((s) => s.id !== sourceId)
                            .map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                    </select>
                </div>
            </div>

            {/* Liste événements */}
            <div className="mb-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-medium">
                        {itemType === 'event' ? 'Événements' : 'Produits'} de « {sourceName} »
                    </h2>
                    <div className="text-sm text-gray-600">Destination : <b>{targetName}</b></div>
                </div>
            </div>

            {!sourceId ? (
                <div className="text-gray-500 italic">Choisissez d’abord une boutique source.</div>
            ) : loading ? (
                <div>Chargement…</div>
            ) : items.length === 0 ? (
                <div className="text-gray-500">Aucun {itemType === 'event' ? 'événement' : 'produit'} trouvé pour cette boutique.</div>
            ) : (
                <div className="border rounded-xl divide-y">
                    {items.map((item) => {
                        // Affichage personnalisé selon le type
                        if (item.__type === 'event') {
                            const ev = item as Event;
                            return (
                                <label key={ev.id} className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer">
                                    <div>
                                        <div className="font-medium">{ev.artist}</div>
                                        <div className="text-xs text-gray-500">
                                            {ev.venue || "—"} {ev.city ? `— ${ev.city}` : ""}
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        className="accent-indigo-600 h-4 w-4"
                                        checked={selected.includes(ev.id)}
                                        onChange={() => toggle(ev.id)}
                                    />
                                </label>
                            );
                        } else {
                            const prod = item as Product;
                            return (
                                <label key={prod.id} className="flex items-center justify-between p-3 hover:bg-gray-50 cursor-pointer">
                                    <div>
                                        <div className="font-medium">{prod.name}</div>
                                        <div className="text-xs text-gray-500">
                                            {prod.type || "—"} {prod.price ? `— ${prod.price}€` : ""}
                                        </div>
                                    </div>
                                    <input
                                        type="checkbox"
                                        className="accent-indigo-600 h-4 w-4"
                                        checked={selected.includes(prod.id)}
                                        onChange={() => toggle(prod.id)}
                                    />
                                </label>
                            );
                        }
                    })}
                </div>
            )}

            {/* Actions */}
            <div className="mt-5 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                    {selected.length > 0 ? `${selected.length} ${itemType === 'event' ? 'événement' : 'produit'}${selected.length > 1 ? "s" : ""} sélectionné${selected.length > 1 ? "s" : ""}` : "Aucune sélection"}
                </div>
                <button
                    onClick={submit}
                    disabled={loading || !sourceId || !targetId || selected.length === 0}
                    className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-60"
                >
                    Créer le cross-sell
                </button>
            </div>

            {msg && <div className="mt-4 text-sm">{msg}</div>}
        </div>
    );
}
