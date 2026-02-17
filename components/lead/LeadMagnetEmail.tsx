"use client";

import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import gsap from "gsap";

const isEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
const isPhone = (val: string) => /^(\+?\d{6,15})$/.test(val.replace(/[\s.-]/g, ""));

function sha256(str: string) {
  return window.crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(str.trim().toLowerCase()))
    .then((buf) =>
      Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("")
    );
}

export default function LeadMagnetCombo({ className }: { className?: string }) {
  const [input, setInput] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (ref.current) {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 1, ease: "power2.out" }
      );
    }
  }, []);

  const handleLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input) return;
    setLoading(true);

    const type = isEmail(input) ? "email" : isPhone(input) ? "phone_number" : null;
    if (!type) {
      setLoading(false);
      alert("Merci d'entrer un email ou téléphone valide.");
      return;
    }

    const hashed = await sha256(input);

    // ✅ Enregistrement dans localStorage pour external_id
    localStorage.setItem("fb_external_id", hashed);
    localStorage.setItem("fb_external_type", type);

    // TikTok (Lead event)
    if (window.ttq) {
      window.ttq.track("Lead", { [type]: hashed });
    }
    // Facebook (Lead event)
    if (window.fbq) {
      window.fbq("track", "Lead", { [type === "phone_number" ? "ph" : "em"]: hashed });
    }

    setDone(true);
    setLoading(false);
    setInput("");
  };

  if (done) {
    return (
      <div className="p-4 rounded-xl bg-green-100 text-green-800 text-center font-semibold shadow">
        🎁 Merci ! Offre privée envoyée dès que dispo.
      </div>
    );
  }

  return (
    <form
      onSubmit={handleLead}
      ref={ref}
      className={className ?? "flex flex-col gap-2"}
      style={{ marginBottom: "2rem" }}
    >
      <label htmlFor="lead-combo" className="font-semibold text-lg">
        🎁 Offre privée (facultatif) :
      </label>
      <Input
        id="lead-combo"
        placeholder="Email ou téléphone"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        autoComplete="email"
        required
        className="w-full rounded-xl px-4 py-2 border border-gray-200"
        disabled={loading}
      />
      <div className="text-xs text-gray-500 mb-2">
        Jamais de spam. Pour recevoir une offre secrète ou un accès prioritaire.
      </div>
      <Button
        type="submit"
        disabled={loading || !input}
        className="rounded-xl px-4 py-2 bg-black text-white"
      >
        {loading ? "Envoi..." : "Recevoir l'offre"}
      </Button>
    </form>
  );
}
