'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import FooterLumin from "@/components/FooterLumin";

export default function DemarrerPage() {
  const [email, setEmail] = useState("");
  const [shopName, setShopName] = useState("");
  const [status, setStatus] = useState("");

  async function handleSignup() {
    setStatus("Chargement...");
    const res = await fetch("/api/quick-signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, shopName })
    });

    const data = await res.json();
    if (res.ok) {
      setStatus("✅ Lien magique envoyé !");
      setTimeout(() => {
        window.location.href = data.redirect;
      }, 900);
    } else {
      setStatus(`❌ ${data.error}`);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-6 py-12 text-center bg-gradient-to-tr from-[#181823] via-[#25213d] to-[#222c3a] text-white">
      <Image src="/images/logo-lumin.svg" alt="Lumin33" width={62} height={62} className="mb-6 drop-shadow-lg" />
      <h1 className="text-4xl sm:text-5xl font-bold mb-6 max-w-2xl leading-tight bg-gradient-to-r from-[#eeaeca] via-[#94bbe9] to-[#a9f1df] text-transparent bg-clip-text">
        Lancez votre boutique <span className="text-[#fff]">en quelques clics gràce à l'IA</span>
      </h1>
      <p className="text-lg sm:text-xl text-neutral-300 mb-8 max-w-xl">
        Créez, gérez et développez votre e-commerce avec paiements intégrés, support 7j/7, et conformité RGPD.
      </p>
      <div className="w-full max-w-md space-y-4 bg-white/5 p-8 rounded-2xl shadow-2xl">
        <input
          type="email"
          className="w-full border border-[#3d3d52] bg-white/10 text-white placeholder:text-neutral-400 rounded px-4 py-3 mb-2 focus:outline-none"
          placeholder="Votre adresse email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="text"
          className="w-full border border-[#3d3d52] bg-white/10 text-white placeholder:text-neutral-400 rounded px-4 py-3 mb-2 focus:outline-none"
          placeholder="Nom de votre boutique"
          value={shopName}
          onChange={(e) => setShopName(e.target.value)}
        />
        <Button onClick={handleSignup} className="w-full bg-[#5ec8f8] text-[#181823] font-bold hover:bg-[#8cd7f6] transition">Créer ma boutique</Button>
        <p className="text-sm text-neutral-400">{status}</p>
      </div>
      <div className="mt-8 text-xs text-neutral-500">
        Besoin d’aide ? <a href="mailto:contact@lumin33.fr" className="underline text-[#8cd7f6]">contact@lumin33.fr</a>
      </div>
      <FooterLumin />
    </div>
  );
}
