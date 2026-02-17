import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCreditBalance } from "@/lib/credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const email = (await cookies()).get("tm_customer_email")?.value || null;
  if (!email) return NextResponse.json({ email: null, balance: 0 });
  const balance = await getCreditBalance(email);
  return NextResponse.json({ email, balance });
}
