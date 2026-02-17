// components/dashboard/ProviderConfigsCrud.tsx
"use client";
import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast"; // Adapte à ton système de toast

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const PROVIDERS = [
  { value: "sogecommerce", label: "Sogecommerce" },
  { value: "paypal", label: "PayPal" },
  { value: "applepay", label: "Apple Pay" },
  // Ajoute d’autres providers ici
];

export function ProviderConfigsCrud({ shopId }: { shopId: string }) {
  const [configs, setConfigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [newProvider, setNewProvider] = useState("");
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");

  // Chargement des configs à l’arrivée
  useEffect(() => {
    if (!shopId) return;
    setLoading(true);
    (async () => {
      const { data } = await supabase
        .from("provider_configs")
        .select("*")
        .eq("shop_id", shopId);
      setConfigs(data ?? []);
      setLoading(false);
    })();
  }, [shopId]);

  // Ajout d’une config
  async function handleAddConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!newProvider || !newKey || !newValue) return;
    setLoading(true);
    const { error } = await supabase.from("provider_configs").insert([
      { shop_id: shopId, provider: newProvider, key: newKey, value: newValue }
    ]);
    if (error) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } else {
      setNewProvider("");
      setNewKey("");
      setNewValue("");
      // Recharge
      const { data } = await supabase
        .from("provider_configs")
        .select("*")
        .eq("shop_id", shopId);
      setConfigs(data ?? []);
      toast({ title: "Clé ajoutée" });
    }
    setLoading(false);
  }

  // Suppression
  async function handleDeleteConfig(id: string) {
    if (!window.confirm("Supprimer cette clé ?")) return;
    setLoading(true);
    await supabase.from("provider_configs").delete().eq("id", id);
    setConfigs(configs.filter(c => c.id !== id));
    toast({ title: "Supprimé" });
    setLoading(false);
  }

  // Début édition inline
  function handleEditStart(id: string, value: string) {
    setEditId(id);
    setEditValue(value);
  }

  // Sauvegarde édition
  async function handleEditConfig(id: string) {
    setLoading(true);
    await supabase.from("provider_configs").update({ value: editValue }).eq("id", id);
    setConfigs(configs.map(c => (c.id === id ? { ...c, value: editValue } : c)));
    setEditId(null);
    setEditValue("");
    toast({ title: "Modifié !" });
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <h4 className="font-semibold">Gestion des credentials providers</h4>
      {loading && <p>Chargement...</p>}
      <div className="space-y-2">
        {configs.map(cfg => (
          <div key={cfg.id} className="flex gap-2 items-center">
            <span className="w-32 text-xs">{cfg.provider} <b>{cfg.key}</b> :</span>
            {editId === cfg.id ? (
              <>
                <Input
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  className="w-40"
                  type={cfg.key.toLowerCase().includes("secret") ? "password" : "text"}
                />
                <Button size="sm" onClick={() => handleEditConfig(cfg.id)}>OK</Button>
                <Button size="sm" variant="outline" onClick={() => setEditId(null)}>Annuler</Button>
              </>
            ) : (
              <>
                <Input
                  value={cfg.value}
                  readOnly
                  className="w-40"
                  type={cfg.key.toLowerCase().includes("secret") ? "password" : "text"}
                />
                <Button size="sm" variant="outline" onClick={() => handleEditStart(cfg.id, cfg.value)}>Edit</Button>
                <Button size="sm" variant="destructive" onClick={() => handleDeleteConfig(cfg.id)}>Suppr</Button>
              </>
            )}
          </div>
        ))}
      </div>
      {/* Ajout */}
      <form onSubmit={handleAddConfig} className="flex gap-2 items-center mt-4">
        <Select value={newProvider} onValueChange={setNewProvider}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Provider" />
          </SelectTrigger>
          <SelectContent>
            {PROVIDERS.map(p => (
              <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input value={newKey} onChange={e => setNewKey(e.target.value)} placeholder="clé (ex: clientId)" className="w-32" />
        <Input value={newValue} onChange={e => setNewValue(e.target.value)} placeholder="valeur" className="w-32" />
        <Button type="submit" disabled={loading}>Ajouter</Button>
      </form>
    </div>
  );
}
