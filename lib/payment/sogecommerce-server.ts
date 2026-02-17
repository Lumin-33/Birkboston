const SOGECOMMERCE_API_URL = process.env.NODE_ENV === "production"
  ? "https://api.sogecommerce.societegenerale.eu/api-payment/V4"
  : "https://api.sogecommerce.com/api-payment/V4";

export async function createPayment(params: {
  amount: number;
  currency: string;
  orderId: string;
  customer: {
    email: string;
    firstName?: string;
    lastName?: string;
  };
}) {
  const merchantId = process.env.SOGECOMMERCE_MERCHANT_ID;
  const secretKey = process.env.SOGECOMMERCE_SECRET_KEY;

  if (!merchantId || !secretKey) {
    throw new Error("Configuration Sogecommerce manquante");
  }

  try {
    const response = await fetch(`${SOGECOMMERCE_API_URL}/Charge/CreatePayment`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${Buffer.from(`${merchantId}:${secretKey}`).toString("base64")}`,
      },
      body: JSON.stringify({
        amount: params.amount,
        currency: params.currency,
        orderId: params.orderId,
        customer: params.customer,
        formAction: "PAYMENT",
      }),
    });

    if (!response.ok) {
      throw new Error(`Erreur Sogecommerce: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Erreur lors de la création du paiement:", error);
    throw error;
  }
}