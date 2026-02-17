"use client";
import { Button } from "@/components/ui/button";

export function PaymentStep({
  value,
  onChange,
  onNext,
  onPrev,
}: {
  value: string;
  onChange: (provider: string) => void;
  onNext: () => void;
  onPrev: () => void;
}) {
  const providers = [
    { value: "sogecommerce", label: "Sogecommerce" },
    { value: "mollie", label: "Mollie" },
    { value: "paypal", label: "PayPal" },
    { value: "stripe", label: "Stripe" },
  ];
  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (value) onNext();
      }}
    >
      <div>
        <div className="flex justify-between mb-3">
          <h2 className="text-lg font-bold">Fournisseur de paiement</h2>
          <Button variant="ghost" type="button" onClick={onPrev}>
            ← Précédent
          </Button>
        </div>
        <div className="flex flex-col gap-3">
          {providers.map((p) => (
            <label
              key={p.value}
              className={`flex items-center gap-3 cursor-pointer rounded-xl px-4 py-3 border shadow-sm transition-all ${
                value === p.value
                  ? "border-[#13C49B] bg-[#13C49B]/10"
                  : "border-gray-200"
              }`}
            >
              <input
                type="radio"
                name="provider"
                value={p.value}
                checked={value === p.value}
                onChange={() => onChange(p.value)}
                className="accent-[#13C49B]"
              />
              {p.label}
            </label>
          ))}
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <Button type="button" onClick={onPrev} variant="outline">
          Précédent
        </Button>
        <Button type="submit" disabled={!value}>
          Suivant
        </Button>
      </div>
    </form>
  );
}
