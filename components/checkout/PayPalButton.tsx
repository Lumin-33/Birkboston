"use client";
import { useEffect, useRef } from "react";

declare global {
  interface Window {
    paypal?: any;
  }
}

type PayPalButtonProps = {
  total: number;
  customerEmail: string;
  shopId: string;
  customerInfo?: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    address?: string;
    city?: string;
    postalCode?: string; // UNIFORMISÉ
    zip?: string; // pour compatibilité descendante
    country?: string;
    email?: string;
    shop_id?: string;
    products?: any;
  };
};

export function PayPalButton({
  total,
  customerEmail,
  shopId,
  customerInfo = {},
}: PayPalButtonProps) {
  const paypalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const PAYPAL_SDK_URL = "https://www.paypal.com/sdk/js?client-id=sb&currency=EUR";
    let script: HTMLScriptElement | null = null;
    let rendered = false;

    document.querySelectorAll('script[src^="https://www.paypal.com/sdk/js"]').forEach(s => s.remove());

    function isPayPalLoaded() {
      return !!window.paypal && typeof window.paypal.Buttons === "function";
    }

    function renderPaypal() {
      if (rendered || !paypalRef.current || !window.paypal || typeof window.paypal.Buttons !== "function") return;
      rendered = true;
      paypalRef.current.innerHTML = "";

      window.paypal.Buttons({
        createOrder: async () => {
          const orderId = `ORDER-${Date.now()}`;
          window.sessionStorage.setItem("paypal_current_order_id", orderId);

          // Uniformise le champ zip/postalCode
          const postalCode = customerInfo.postalCode || customerInfo.zip || "";

          // Transmet tous les champs au backend
          await fetch("/api/quick-signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: customerEmail,
              orderId,
              ...customerInfo,
              postalCode, // priorité à postalCode
              shop_id: shopId,
              amount: total,
             products: Array.isArray(customerInfo.products) ? customerInfo.products : [],

            }),
          });

          // Compose le payload PayPal
          const payload = {
            shopId,
            orderId,
            firstName: customerInfo.firstName,
            lastName: customerInfo.lastName,
            email: customerEmail,
            phone: customerInfo.phone,
            address: customerInfo.address,
            city: customerInfo.city,
            postalCode,
            country: customerInfo.country,
            amount: total,
           products: Array.isArray(customerInfo.products) ? customerInfo.products : [],

            // Patch : la logique du proxy/paypal va tout normaliser !
            intent: "CAPTURE",
            purchase_units: [
              {
                amount: {
                  value: total.toFixed(2),
                  currency_code: "EUR"
                },
                custom_id: orderId,
                shipping: {
                  name: {
                    full_name: `${customerInfo.firstName || ""} ${customerInfo.lastName || ""}`.trim()
                  },
                  address: {
                    address_line_1: customerInfo.address || "",
                    admin_area_2: customerInfo.city || "",
                    postal_code: postalCode || "",
                    country_code: (customerInfo.country || "FR").toUpperCase(),
                  }
                }
              }
            ],
            payer: {
              email_address: customerEmail,
              name: {
                given_name: customerInfo.firstName || "",
                surname: customerInfo.lastName || ""
              },
              address: {
                address_line_1: customerInfo.address || "",
                admin_area_2: customerInfo.city || "",
                postal_code: postalCode || "",
                country_code: (customerInfo.country || "FR").toUpperCase(),
              },
              phone: customerInfo.phone ? {
                phone_number: { national_number: customerInfo.phone.replace(/\s+/g, '') }
              } : undefined
            },
            application_context: {
              brand_name: "LUMIN33",
              landing_page: "LOGIN",
              user_action: "PAY_NOW",
              shipping_preference: "NO_SHIPPING",
              payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED",
              return_url: `https://${window.location.host}/fr/merci?order=${orderId}`,
              cancel_url: `https://${window.location.host}/fr/checkout?order=${orderId}`,
            }
          };

          console.log("[PAYPAL BUTTON] Payload envoyé au proxy:", payload);

          const res = await fetch("/api/proxy/paypal", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const order = await res.json();
          return order.id;
        },
        onApprove: async () => {
          const orderId = window.sessionStorage.getItem("paypal_current_order_id");
          window.location.href = `/merci?order=${orderId}`;
        },
        onError: (err: { message: string }) => {
          alert("Erreur PayPal: " + err?.message);
        },
      }).render(paypalRef.current);
    }

    if (!isPayPalLoaded()) {
      script = document.createElement("script");
      script.src = PAYPAL_SDK_URL;
      script.async = true;
      script.onload = renderPaypal;
      document.body.appendChild(script);
    } else {
      renderPaypal();
    }

    return () => {
      if (paypalRef.current) paypalRef.current.innerHTML = "";
      document.querySelectorAll('script[src^="https://www.paypal.com/sdk/js"]').forEach(s => s.remove());
    };
  }, [
    total,
    customerEmail,
    shopId,
    customerInfo.firstName,
    customerInfo.lastName,
    customerInfo.phone,
    customerInfo.address,
    customerInfo.city,
    customerInfo.postalCode,
    customerInfo.zip,
    customerInfo.country,
    customerInfo.products,
  ]);

  return <div ref={paypalRef} />;
}
