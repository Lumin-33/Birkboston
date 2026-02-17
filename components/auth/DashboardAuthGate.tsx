// components/auth/DashboardAuthGate.tsx
"use client"
import { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import type { Database } from "@/types/supabase.types";
import { useEffect, useState } from "react";

type Props = {
  children: ReactNode;
  role?: "admin" | "supplier" | string;
};

export default function DashboardAuthGate({ children, role }: Props) {
  const router = useRouter();
  const supabase = createClientComponentClient<Database>();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const { data, error } = await supabase.auth.getSession();
      const user = data?.session?.user;
      if (!user) {
        router.replace("/dashboard/login");
        return;
      }
      if (role && user.user_metadata?.role !== role) {
        router.replace("/unauthorized");
        return;
      }
      setAuthorized(true);
    };
    checkAuth();
    // eslint-disable-next-line
  }, []);

  if (!authorized) {
    return <div className="text-center py-10 text-gray-500">Chargement…</div>;
  }

  return <>{children}</>;
}
