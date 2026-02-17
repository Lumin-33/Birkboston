// app/dashboard/templates/page.tsx

"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./page.module.css";

type TemplateMeta = {
  slug: string;
  name: string;
  file?: string;
  preview?: string;
  description?: string;
};

type PaymentMethod = {
  id: string;
  payment_method_id: string;
  name: string;
  description?: string;
  enabled: boolean;
  config?: Record<string, any>;
};

type Shop = {
  id: string;
  name: string;
  slug: string;
  template?: string;
};

export default function TemplatesAdminPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const shopIdParam = searchParams.get("shop_id");

  const [templates, setTemplates] = useState<TemplateMeta[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [selectedShop, setSelectedShop] = useState<string>(shopIdParam || "");
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [saveLoading, setSaveLoading] = useState(false);
  const [message, setMessage] = useState("");

  // 1️⃣ Charger les templates et boutiques
  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard/templates").then((r) => r.json()),
      fetch("/api/dashboard/all-shops").then((r) => r.json()),
    ])
      .then(([templatesData, shopsData]) => {
        const dbTemplates = templatesData.dbTemplates || [];
        const fsTemplates = templatesData.fsTemplates || [];
        
        // Combiner templates DB et filesystem
        const allTemplates = [
          ...dbTemplates.map((t: any) => ({
            slug: t.slug,
            name: t.name,
            preview: t.preview,
            description: t.description,
          })),
          ...fsTemplates.map((t: any) => ({
            slug: t.slug,
            name: t.name,
            file: t.file,
            preview: t.preview,
          })),
        ];

        setTemplates(allTemplates);
        setShops(shopsData.shops || []);
      })
      .finally(() => setLoading(false));
  }, []);

  // 2️⃣ Charger la config du template sélectionné
  useEffect(() => {
    if (!selectedTemplate || !selectedShop) return;

    setPaymentMethods([]);
    setMessage("");

    fetch(`/api/dashboard/templates/${selectedTemplate}/config?shop_id=${selectedShop}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setPaymentMethods(data.paymentMethods || []);
        } else {
          setMessage(`⚠️ ${data.error || "Erreur lors du chargement"}`);
        }
      })
      .catch((err) => {
        console.error("Erreur chargement config:", err);
        setMessage("❌ Erreur lors du chargement de la configuration");
      });
  }, [selectedTemplate, selectedShop]);

  // 3️⃣ Basculer une méthode de paiement
  const togglePaymentMethod = (methodId: string) => {
    setPaymentMethods((prev) =>
      prev.map((m) => (m.id === methodId ? { ...m, enabled: !m.enabled } : m))
    );
  };

  // 4️⃣ Sauvegarder la configuration
  const handleSaveConfig = async () => {
    if (!selectedTemplate || !selectedShop) {
      setMessage("⚠️ Veuillez sélectionner un template et une boutique");
      return;
    }

    setSaveLoading(true);
    setMessage("");

    try {
      const res = await fetch(
        `/api/dashboard/templates/${selectedTemplate}/config?shop_id=${selectedShop}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentMethods }),
        }
      );

      const data = await res.json();

      if (res.ok && data.success) {
        setMessage("✅ Configuration sauvegardée avec succès!");
      } else {
        setMessage(`❌ ${data.error || "Erreur lors de la sauvegarde"}`);
      }
    } catch (err) {
      console.error("Erreur save:", err);
      setMessage("❌ Erreur lors de la sauvegarde");
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <h1>🎨 Gestion des Templates</h1>

      {/* Sélection de la boutique */}
      <section className={styles.section}>
        <h2>Boutique</h2>
        <select
          value={selectedShop}
          onChange={(e) => setSelectedShop(e.target.value)}
          className={styles.select}
          aria-label="Sélectionner une boutique"
        >
          <option value="">-- Sélectionnez une boutique --</option>
          {shops.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {shop.name} ({shop.slug})
            </option>
          ))}
        </select>
      </section>

      {/* Section 1: Choix du template */}
      <section className={styles.section}>
        <h2>Template</h2>
        {loading ? (
          <div>Chargement des templates…</div>
        ) : (
          <div className={styles.templateGrid}>
            {templates.map((tpl) => (
              <div
                key={tpl.slug}
                className={`${styles.templateCard} ${
                  selectedTemplate === tpl.slug ? styles.active : ""
                }`}
                onClick={() => setSelectedTemplate(tpl.slug)}
              >
                {tpl.preview && (
                  <img
                    src={tpl.preview}
                    alt={tpl.name}
                    className={styles.previewImage}
                  />
                )}
                <h3>{tpl.name}</h3>
                {tpl.description && <p className={styles.desc}>{tpl.description}</p>}
                {tpl.file && <code className={styles.file}>{tpl.file}</code>}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Configuration des méthodes de paiement */}
      {selectedTemplate && selectedShop && (
        <section className={styles.section}>
          <h2>💳 Méthodes de paiement</h2>

          {paymentMethods.length === 0 ? (
            <p className={styles.noMethods}>
              Aucune méthode de paiement disponible pour ce template.
            </p>
          ) : (
            <div className={styles.methodsList}>
              {paymentMethods.map((method) => (
                <label key={method.id} className={styles.methodItem}>
                  <input
                    type="checkbox"
                    checked={method.enabled}
                    onChange={() => togglePaymentMethod(method.id)}
                  />
                  <div className={styles.methodInfo}>
                    <span className={styles.methodName}>{method.name}</span>
                    {method.description && (
                      <span className={styles.methodDesc}>{method.description}</span>
                    )}
                  </div>
                  {method.enabled && <span className={styles.badge}>✓</span>}
                </label>
              ))}
            </div>
          )}

          {/* Message de statut */}
          {message && (
            <div
              className={`${styles.message} ${
                message.includes("✅") ? styles.success : styles.error
              }`}
            >
              {message}
            </div>
          )}

          {/* Bouton de sauvegarde */}
          <div className={styles.actions}>
            <button
              onClick={handleSaveConfig}
              disabled={saveLoading || paymentMethods.length === 0}
              className={styles.buttonPrimary}
            >
              {saveLoading ? "Sauvegarde..." : "💾 Sauvegarder"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
