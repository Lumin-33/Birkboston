// components/dashboard/DashboardServerGate.tsx
import { redirect } from "next/navigation";
import type { Database } from "@/types/supabase.types";
import { getServerSupabaseClient } from "@/lib/supabase/server-client";

export default async function DashboardServerGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getServerSupabaseClient(); // ✅

  const { data: { session } } = await supabase.auth.getSession();
  const { data: { user } } = await supabase.auth.getUser();

  const role = (user?.user_metadata?.role as "admin" | "collaborateur" | undefined) ?? "collaborateur";

  if (!session || role !== "admin") {
    redirect("/dashboard/login");
  }

  return <>{children}</>;
}
