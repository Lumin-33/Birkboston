"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { IdentityStep } from "@/components/dashboard/create-shop-steps/IdentityStep";
import { TemplateStep } from "@/components/dashboard/create-shop-steps/TemplateStep";
import { ColorsStep } from "@/components/dashboard/create-shop-steps/ColorsStep";
import { ComponentsStep } from "@/components/dashboard/create-shop-steps/ComponentsStep";
import { PaymentStep } from "@/components/dashboard/create-shop-steps/PaymentStep";
import { DomainStep } from "@/components/dashboard/create-shop-steps/DomainStep";
import { SummaryStep } from "@/components/dashboard/create-shop-steps/SummaryStep";
import { Stepper } from "@/components/dashboard/create-shop-steps/Stepper";

import type { Template, FormState } from "@/types/create-shop";

const STEPS = [
  "IDENTITÉ",
  "TEMPLATE",
  "COULEURS",
  "COMPOSANTS",
  "PAIEMENT",
  "DOMAINE",
  "RÉCAPITULATIF",
];

const initialForm: FormState = {
  name: "",
  slug: "",
  template: "",
  colors: {},
  components: [],
  payment_provider: "",
  templateObj: null,
  custom_domain: "",
};

export default function CreateShopPage() {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>(initialForm);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shopSlug, setShopSlug] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!containerRef.current) return;
    gsap.fromTo(
      containerRef.current,
      { opacity: 0, y: 30 },
      { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }
    );
    if (progressRef.current) {
      gsap.fromTo(
        progressRef.current,
        { scale: 0.92 },
        { scale: 1, duration: 0.35, ease: "back.out(2)" }
      );
    }
  }, [step]);

  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));
  const reset = () => {
    setForm(initialForm);
    setSuccess(false);
    setError(null);
    setStep(0);
    setShopSlug(null);
  };

  const updateForm = (vals: Partial<FormState>) =>
    setForm((f) => ({ ...f, ...vals }));

  function renderStep() {
    switch (step) {
      case 0:
        return (
          <IdentityStep values={form} onChange={updateForm} onNext={next} />
        );
      case 1:
        return (
          <TemplateStep
            selectedSlug={form.template}
            onSelect={(template: string, templateObj: Template) =>
              updateForm({
                template,
                templateObj,
                colors: templateObj.default_colors,
                components: templateObj.default_components,
              })
            }
            onNext={next}
            onPrev={prev}
          />
        );
      case 2:
        return (
          <ColorsStep
            values={{
              colors: form.colors,
              templateObj: { default_colors: form.templateObj?.default_colors },
            }}
            onChange={({ colors }) => updateForm({ colors: colors! })}
            onNext={next}
            onPrev={prev}
          />
        );
      case 3:
        return (
          <ComponentsStep
            values={form}
            onChange={updateForm}
            onNext={next}
            onPrev={prev}
          />
        );
      case 4:
        return (
          <PaymentStep
            value={form.payment_provider}
            onChange={(provider: string) =>
              updateForm({ payment_provider: provider })
            }
            onNext={next}
            onPrev={prev}
          />
        );
      case 5:
        return (
          <DomainStep
            value={form.custom_domain || ""}
            slug={form.slug}
            onChange={(domain: string) =>
              updateForm({ custom_domain: domain })
            }
            onNext={next}
            onPrev={prev}
          />
        );
      case 6:
        return (
          <SummaryStep
            form={form}
            loading={loading}
            error={error}
            success={success}
            onPrev={prev}
            onSubmit={async () => {
              setLoading(true);
              setError(null);
              setSuccess(false);
              try {
                const res = await fetch("/api/dashboard/shops/create-full", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name: form.name,
                    slug: form.slug,
                    template: form.template,
                    theme_config: {
                      colors: form.colors,
                      components: form.components,
                      template: form.template,
                    },
                    payment_provider: form.payment_provider,
                    custom_domain: form.custom_domain || null,
                    github_template_owner: process.env.NEXT_PUBLIC_GITHUB_TEMPLATE_OWNER,
                    github_template_repo: form.template,
                  }),
                });
                if (!res.ok) throw new Error(await res.text());
                const data = await res.json();
                console.log('✅ Boutique créée:', data);
                setSuccess(true);
                setShopSlug(form.slug);
                setTimeout(() => {
                  router.push(`/dashboard/shops/${form.slug}/edit`);
                }, 900);
              } catch (e: any) {
                setError(e.message);
              }
              setLoading(false);
            }}
            onReset={reset}
            shopSlug={shopSlug}
          />
        );
      default:
        return <div>Work in progress…</div>;
    }
  }

  return (
    <div className="max-w-xl mx-auto py-12">
      <h1 className="text-3xl font-bold mb-8 text-center">
        Créer une boutique en moins de 5 min
      </h1>
      <div ref={progressRef}>
        <Stepper current={step} steps={STEPS} />
      </div>
      <div className="mt-10 min-h-[440px]" ref={containerRef}>
        {renderStep()}
      </div>
    </div>
  );
}
