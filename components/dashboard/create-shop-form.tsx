"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export function CreateShopForm() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreateShop(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/shops", {
      method: "POST",
      body: JSON.stringify({ name, slug, domain }),
    });

    const result = await res.json();
    setLoading(false);

    if (!res.ok) {
      toast({ title: "Erreur", description: result.error, variant: "destructive" });
      return;
    }

    toast({ title: "Boutique créée avec succès" });
    setName("");
    setSlug("");
    setDomain("");
  }

  return (
    <form onSubmit={handleCreateShop} className="space-y-4 max-w-lg">
      <div>
        <label className="block text-sm font-medium">Nom de la boutique</label>
        <Input value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div>
        <label className="block text-sm font-medium">Slug</label>
        <Input value={slug} onChange={(e) => setSlug(e.target.value)} required />
      </div>
      <div>
        <label className="block text-sm font-medium">Domaine (ex: mygoosefrance.fr)</label>
        <Input value={domain} onChange={(e) => setDomain(e.target.value)} required />
      </div>
      <Button type="submit" disabled={loading}>
        {loading ? "Création..." : "Créer la boutique"}
      </Button>
    </form>
  );
}