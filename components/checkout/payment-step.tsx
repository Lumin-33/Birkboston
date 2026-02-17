// components/checkout/payment-step.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useCheckout } from "./checkout-provider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useTracking } from "@/lib/tracking/tracking-provider";
import { createSogecommerceFormToken } from "@/lib/payment/sogecommerce";
import SogecommerceForm from "@/components/checkout/sogecommerce-form";
import { Loader2, CreditCard, Banknote } from "lucide-react";
import { PayPalLogo } from "@/components/icons/PayPalLogo";
import { PayPalButton } from "@/components/checkout/PayPalButton";
import { motion, AnimatePresence } from "framer-motion";
import TrustpilotBadge from "@/components/TrustpilotBadge";

type Method = "card" | "paypal" | "mollie";

export function PaymentStep({ locale }: { locale: string }) {
  const router = useRouter();
  const {
    shopId,
    total,
    customerEmail,
    nextStep,
    orderTrackingId,
    customerInfo,
    promoCode,
    discount,
  } = useCheckout();

  const [paymentMethod, setPaymentMethod] = useState<Method>("mollie");
  const [formToken, setFormToken] = useState<Record<string, string> | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const { trackEvent } = useTracking();

  useEffect(() => {
    if (paymentMethod === "card" && !formToken) {
      setLoading(true);
      createSogecommerceFormToken(
        `ORDER-${Date.now()}`,
        orderTrackingId || "",
        total,
        {
          email: customerEmail || "",
          ...(customerInfo || {}),
        }
      )
        .then((token) =>
          setFormToken(typeof token === "string" ? JSON.parse(token) : token)
        )
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [paymentMethod, orderTrackingId, total, customerEmail, customerInfo]);

  const handleMolliePayment = async () => {
    setLoading(true);
    trackEvent("payment_initiated", { amount: total, method: "mollie" });
    try {
      const res = await fetch("/api/mollie/create-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: total,
          description: "Achat",
          orderId: orderTrackingId || `ORDER-${Date.now()}`,
          locale: "fr_FR",
          customer: {
            givenName: customerInfo?.firstName || "",
            familyName: customerInfo?.lastName || "",
            email: customerEmail || "",
            streetAndNumber: customerInfo?.address || "",
            postalCode: customerInfo?.postalCode || "",
            city: customerInfo?.city || "",
            country: customerInfo?.country || "FR",
          },
          shopDomain: shopId,
          promoCode: promoCode || null,
          discount: typeof discount === "number" ? discount : 0,
        }),
      });
      const { url } = await res.json();
      if (url) window.location.href = url;
      else throw new Error();
    } catch {
      alert("Erreur de paiement Mollie.");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    trackEvent("payment_initiated", {
      amount: total,
      method: paymentMethod,
    });
    if (paymentMethod === "card") nextStep();
    else if (paymentMethod === "mollie") handleMolliePayment();
  };

  return (
    <div className="flex justify-center items-center min-h-[80vh] bg-gradient-to-b from-[#f7f7fa] to-white py-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white shadow-lg rounded-2xl p-6 space-y-6"
      >
        <h2 className="text-2xl font-bold">Choix du paiement</h2>

        <div className="flex justify-between p-4 bg-gray-50 rounded-lg border">
          <span>Total à payer</span>
          <span className="font-bold">{total.toFixed(2)} €</span>
        </div>

        <TrustpilotBadge reviews={[]} />

        <RadioGroup
          value={paymentMethod}
          onValueChange={(v) => setPaymentMethod(v as Method)}
          className="flex gap-4"
        >
          <RadioGroupItem value="card" id="card" className="sr-only" />
          <Label
            htmlFor="card"
            className={`flex-1 p-4 border rounded-lg cursor-pointer ${
              paymentMethod === "card"
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200"
            }`}
          >
            <CreditCard className="mb-2 text-blue-500" />
            CB (Sogecommerce)
          </Label>

          <RadioGroupItem value="paypal" id="paypal" className="sr-only" />
          <Label
            htmlFor="paypal"
            className={`flex-1 p-4 border rounded-lg cursor-pointer ${
              paymentMethod === "paypal"
                ? "border-yellow-400 bg-yellow-50"
                : "border-gray-200"
            }`}
          >
            <PayPalLogo className="mb-2" />
            PayPal
          </Label>

          <RadioGroupItem value="mollie" id="mollie" className="sr-only" />
          <Label
            htmlFor="mollie"
            className={`flex-1 p-4 border rounded-lg cursor-pointer ${
              paymentMethod === "mollie"
                ? "border-green-500 bg-green-50"
                : "border-gray-200"
            }`}
          >
            <Banknote className="mb-2 text-green-500" />
            Mollie
          </Label>
        </RadioGroup>

        <AnimatePresence mode="wait">
          {paymentMethod === "card" && (
            <motion.div
              key="card"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {formToken && !loading ? (
                <SogecommerceForm formToken={formToken} />
              ) : (
                <div className="py-8 text-center">
                  <Loader2 className="animate-spin" /> Chargement…
                </div>
              )}
            </motion.div>
          )}

          {paymentMethod === "paypal" && (
            <motion.div
              key="paypal"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex justify-center"
            >
              <PayPalButton
                total={total}
                customerEmail={customerEmail || ""}
                shopId={shopId || ""}
              />
            </motion.div>
          )}

          {paymentMethod === "mollie" && (
            <motion.div
              key="mollie"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center gap-4"
            >
              <Button
                type="button"
                onClick={handleMolliePayment}
                disabled={loading}
                className="px-6 py-3 bg-green-600 text-white rounded-lg"
              >
                {loading ? "Redirection…" : "Payer avec Mollie"}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() =>
              router.push(`/${locale}/cart?order=${orderTrackingId}`)
            }
          >
            ← Retour
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Chargement…" : "Valider"}
          </Button>
        </div>
      </form>
    </div>
  );
}
