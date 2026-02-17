"use client";
import { useState } from "react";
import { Phone, Mail } from "lucide-react";

export default function ContactPage() {
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setState("success");
        setForm({ name: "", email: "", message: "" });
      } else {
        setState("error");
        setError(data.error || "Erreur d’envoi.");
      }
    } catch {
      setState("error");
      setError("Erreur réseau ou serveur.");
    }
  };

  return (
    <main
  className="flex flex-col items-center justify-start min-h-[85vh] pt-60 sm:pt-40 px-2 sm:px-0"
  style={{ background: "#fff" }}
>
  <h1 className="text-3xl sm:text-4xl font-extrabold mb-10 text-center text-[#bfa46f] tracking-tight">
    Contact & Support Client
  </h1>

      {/* Bloc support client */}
      <div className="w-full max-w-md mb-8 rounded-3xl border border-[#f6e9d2] bg-black/90 shadow-xl px-6 py-7 flex flex-col items-center gap-2">
        <div className="flex items-center justify-center w-14 h-14 rounded-full bg-white/10 mb-2 shadow">
          <Phone className="w-8 h-8 text-white drop-shadow" />
        </div>
        <div className="text-white font-bold text-lg text-center">
          Une question ou un souci avec votre commande ?
        </div>
        <a
          href="tel:+33189715192"
          className="mt-1 inline-flex items-center justify-center gap-2 bg-white text-black px-5 py-3 rounded-xl font-bold shadow hover:bg-neutral-200 transition text-base"
        >
          <Phone className="w-5 h-5 text-black" />
          Appeler le support : +33 1 89 71 51 92
        </a>
        <span className="block text-white/80 text-xs text-center mt-1">
          Notre équipe s’occupe de vous 7j/7.
        </span>
      </div>

      {/* Bloc formulaire */}
      <div className="w-full max-w-md bg-white/90 rounded-3xl shadow border border-[#f6e9d2] flex flex-col items-center mb-16">
        <div className="flex items-center justify-center gap-2 mb-3 mt-5">
          <Mail className="w-6 h-6 text-[#bfa46f]" />
          <span className="text-lg font-bold text-[#232526]">Formulaire de contact</span>
        </div>
        <form className="space-y-4 w-full px-7 pb-7" onSubmit={handleSubmit}>
          <input
            type="text"
            name="name"
            placeholder="Votre nom"
            value={form.name}
            onChange={handleChange}
            required
            className="w-full p-3 border border-[#f6e9d2] bg-white/70 text-black/80 rounded-xl placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-[#bfa46f]"
          />
          <input
            type="email"
            name="email"
            placeholder="Votre email"
            value={form.email}
            onChange={handleChange}
            required
            className="w-full p-3 border border-[#f6e9d2] bg-white/70 text-black/80 rounded-xl placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-[#bfa46f]"
          />
          <textarea
            name="message"
            placeholder="Votre message"
            value={form.message}
            onChange={handleChange}
            required
            className="w-full p-3 border border-[#f6e9d2] bg-white/70 text-black/80 rounded-xl min-h-[100px] placeholder-black/30 focus:outline-none focus:ring-2 focus:ring-[#bfa46f]"
          />
          <button
            type="submit"
            className="w-full bg-gradient-to-r from-[#d4b483] to-[#bfa46f] text-black py-3 rounded-xl font-bold transition hover:brightness-110"
            disabled={state === "loading"}
          >
            {state === "loading" ? "Envoi..." : "Envoyer"}
          </button>
          {state === "success" && (
            <div className="text-green-600 font-medium text-center">Message envoyé, merci !</div>
          )}
          {state === "error" && error && (
            <div className="text-red-500 font-medium text-center">{error}</div>
          )}
        </form>
      </div>
    </main>
  );
}
