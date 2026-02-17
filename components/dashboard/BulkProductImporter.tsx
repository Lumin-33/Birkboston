"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type ImportResult = { inserted: number; skipped: number; errors: string[]; total: number };

export default function BulkProductImporter() {
  const [file, setFile] = useState<File | null>(null);
  const [textInput, setTextInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [result, setResult] = useState<ImportResult | null>(null);
  const cancelFlag = useRef({ cancel: false });

  // Parse CSV ou textarea : [ { url, prix } ]
  const parseInput = async (): Promise<{ url: string; prix: string }[]> => {
    let lines: string[] = [];
    if (file) {
      const text = await file.text();
      lines = text.split(/\r?\n/).filter(Boolean);
    } else if (textInput.trim()) {
      lines = textInput.split(/\r?\n/).filter(Boolean);
    }
    // Ignore header
    if (lines[0]?.toLowerCase().includes("url")) lines = lines.slice(1);
    return lines
      .map((line) => {
        const [url, prix] = line.split(",");
        return { url: url?.trim(), prix: prix?.replace(/[^\d.]/g, "").trim() };
      })
      .filter((p) => p.url && p.prix);
  };

  const handleImport = async () => {
    setResult(null);
    setLoading(true);
    cancelFlag.current.cancel = false;

    const products = await parseInput();
    setProgress({ done: 0, total: products.length });

    const MAX_PARALLEL = 5;
    let inserted = 0,
      skipped = 0,
      errors: string[] = [];

    for (let i = 0; i < products.length; i += MAX_PARALLEL) {
      if (cancelFlag.current.cancel) break;
      const chunk = products.slice(i, i + MAX_PARALLEL);
      const results = await Promise.all(
        chunk.map((p) =>
          fetch(`/api/scrape-product?urls=${encodeURIComponent(p.url)}&price=${encodeURIComponent(p.prix)}`)
            .then((r) => r.json())
            .catch((e) => ({ success: false, error: String(e) }))
        )
      );
      for (const res of results) {
        if (res.success) {
          inserted += res.inserted || 0;
          skipped += res.skipped || 0;
        }
        if (res.errors?.length) errors.push(...res.errors);
      }
      setProgress((prev) => ({
        ...prev,
        done: Math.min(prev.done + chunk.length, products.length),
      }));
    }

    setResult({ inserted, skipped, errors, total: products.length });
    setLoading(false);
    setProgress({ done: 0, total: 0 });
  };

  // Annulation :
  const handleCancel = () => {
    cancelFlag.current.cancel = true;
    setLoading(false);
    setProgress({ done: 0, total: 0 });
  };

  return (
    <div className="my-8 p-4 border rounded bg-white shadow space-y-4">
      <h3 className="font-bold mb-2">Importation massive de produits</h3>
      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1">
          <label className="text-sm font-semibold">Colle ici (format url,prix par ligne) :</label>
          <textarea
            rows={7}
            className="w-full mt-1 border rounded px-2 py-1 text-sm font-mono"
            value={textInput}
            disabled={loading}
            placeholder={`https://.../product1,115\nhttps://.../product2,130`}
            onChange={(e) => {
              setTextInput(e.target.value);
              setFile(null);
            }}
          />
        </div>
        <div className="flex flex-col items-start gap-2 mt-2 md:mt-0">
          <label className="text-sm font-semibold">Ou charge un fichier CSV :</label>
          <input
            type="file"
            accept=".csv"
            disabled={loading}
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setTextInput("");
            }}
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <Button onClick={handleImport} disabled={loading || (!file && !textInput.trim())}>
          {loading ? "Import en cours..." : "Lancer l'import"}
        </Button>
        {loading && (
          <Button variant="destructive" type="button" onClick={handleCancel}>
            Annuler
          </Button>
        )}
      </div>

      {loading && (
        <div className="text-sm text-blue-700">
          Progression : {progress.done} / {progress.total} produits importés...
        </div>
      )}

      {result && (
        <div className="mt-4">
          <div>✅ Importés : {result.inserted} / {result.total}</div>
          <div>⚠️ Doublons (ignorés) : {result.skipped}</div>
          {result.errors?.length > 0 && (
            <details className="mt-2">
              <summary>Erreurs ({result.errors.length})</summary>
              <ul className="text-xs max-h-40 overflow-auto">
                {result.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
      <p className="text-xs text-gray-500 mt-2">
        Format attendu : url,prix (une ligne par produit, en-tête facultatif)<br />
        Exemple :<br />
        <code>https://.../product1,115</code>
        <br />
        <code>https://.../product2,130</code>
      </p>
    </div>
  );
}