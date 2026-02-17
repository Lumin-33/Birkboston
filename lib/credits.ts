// lib/credits.ts
import supabase from "@/lib/supabase/service-client";

export async function getCreditBalance(email: string): Promise<number> {
  if (!email) return 0;
  const { data, error } = await supabase
    .from("customer_credits")
    .select("balance")
    .eq("email", email)
    .gt("balance", 0);

  if (error || !data) return 0;
  return data.reduce((sum, r) => sum + Number(r.balance || 0), 0);
}

// Consommation FIFO via une petite RPC pour garder l’atomicité
export async function consumeCredit(email: string, amount: number): Promise<void> {
  if (amount <= 0) return;
  const { error } = await supabase.rpc("consume_credit_fifo", {
    p_email: email,
    p_amount: amount,
  });
  if (error) throw error;
}
