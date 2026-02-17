// app/dashboard/shops/connect/page.tsx
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ConnectShopPage() {
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleConnect(e: { preventDefault: () => void; }) {
    e.preventDefault();
    setLoading(true);
    // Appelle ton endpoint /api/shops pour créer la boutique
    const res = await fetch("/api/shops", {
      method: "POST",
      body: JSON.stringify({ name, custom_domain: domain }),
      headers: { "Content-Type": "application/json" },
    });
    setLoading(false);
    setSuccess(res.ok);
  }

  return (
    <form className="max-w-md mx-auto mt-10 bg-white p-8 rounded-2xl shadow" onSubmit={handleConnect}>
      <h2 className="text-2xl font-bold text-[#13C49B] mb-6">Pluguer une boutique</h2>
      <div className="mb-5">
        <label className="font-semibold text-[#13C49B]">Nom de la boutique</label>
        <Input value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <div className="mb-7">
        <label className="font-semibold text-[#13C49B]">Domaine personnalisé</label>
        <Input value={domain} onChange={e => setDomain(e.target.value)} placeholder="ex: boutique.com" required />
      </div>
      <Button type="submit" className="w-full" disabled={loading}>{loading ? "Connexion..." : "Pluguer"}</Button>
      {success && <div className="mt-5 text-green-600 font-bold">Boutique ajoutée !</div>}
    </form>
  );
}
