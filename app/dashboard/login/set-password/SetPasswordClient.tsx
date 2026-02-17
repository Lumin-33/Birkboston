"use client";

import { useEffect, useState } from "react";

export default function SetPasswordClient({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError("Lien invalide ou manquant.");
      setLoading(false);
      return;
    }

    const verify = async () => {
      try {
        const res = await fetch("/api/auth/verify-invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const json = await res.json();

        if (!res.ok) {
          setError(json.error || "Lien invalide ou expiré.");
          return;
        }

        setReady(true);
      } catch {
        setError("Impossible de vérifier le lien.");
      } finally {
        setLoading(false);
      }
    };

    verify();
  }, [token]);

  const submit = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/consume-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Erreur lors de l’activation.");
        return;
      }

      setSuccess(true);
      window.location.href = "/dashboard/login";
    } catch {
      setError("Erreur réseau.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <p className="text-center">Chargement…</p>;
  }

  if (success) {
    return <p className="text-center">Compte activé 🎉</p>;
  }

  return (
    <div className="max-w-sm mx-auto bg-white p-6 rounded shadow">
      <h1 className="text-lg font-semibold mb-2">Créer votre mot de passe</h1>

      {error && (
        <div className="mb-3 rounded bg-red-100 text-red-700 p-2 text-sm">
          {error}
        </div>
      )}

      {ready && (
        <>
          <input
            type="password"
            placeholder="Au moins 8 caractères"
            className="w-full border p-2 rounded mb-3"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            disabled={password.length < 8 || loading}
            onClick={submit}
            className="w-full bg-black text-white py-2 rounded disabled:opacity-50"
          >
            Valider
          </button>
        </>
      )}
    </div>
  );
}