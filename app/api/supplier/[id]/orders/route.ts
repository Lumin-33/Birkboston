// app/api/supplier/[id]/orders/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs';
import type { Database } from '@/types/supabase.types';

type ShopIdRow = Pick<Database["public"]["Tables"]["shops"]["Row"], "id">;
type OrderListRow = Pick<
  Database["public"]["Tables"]["orders"]["Row"],
  "id" | "order_id" | "status" | "total" | "created_at" | "customer_id"
>;
type CustomerLite = Pick<
  Database["public"]["Tables"]["customers"]["Row"],
  "id" | "email"
> & { first_name?: string | null; last_name?: string | null };

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const supplierId = params.id;

  // AuthN via middleware; only allow admin or the supplier owner
  const res = NextResponse.next();
  const supaAuth = createMiddlewareClient<Database>({ req: request, res });
  const { data: { user } } = await supaAuth.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const callerRole = (user.user_metadata as any)?.role;
  let isAllowed = callerRole === 'admin';
  if (!isAllowed) {
    // If not admin, verify user is the supplier owner by email match
    const { data: supplierByEmail } = await supaAuth
      .from('suppliers' as any)
      .select('id,email')
      .eq('email', user.email)
      .maybeSingle();
    if (supplierByEmail?.id && supplierByEmail.id === supplierId) {
      isAllowed = true;
    }
  }
  if (!isAllowed) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const supabase = createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 1) Shops du supplier (on caste localement pour forcer {id:string})
  const { data: rawShops, error: shopsError } = await (supabase as any)
    .from("shops" as any)
    .select("id")
    .eq("supplier_id", supplierId);

  if (shopsError) {
    return NextResponse.json({ error: shopsError.message }, { status: 500 });
  }
  const shops = (rawShops ?? []) as ShopIdRow[];
  if (shops.length === 0) {
    return NextResponse.json({ orders: [] });
  }

  const shopIds = shops.map((s) => s.id);

  // 2) Commandes des shops
  const { data: rawOrders, error: ordersError } = await (supabase as any)
    .from("orders" as any)
    .select("id,order_id,status,total,created_at,customer_id")
    .in("shop_id", shopIds);

  if (ordersError) {
    return NextResponse.json({ error: ordersError.message }, { status: 500 });
  }
  const orders = (rawOrders ?? []) as OrderListRow[];

  // 3) Joindre info client (optionnel ; on limite aux IDs utiles)
  let ordersWithCustomer = orders;
  if (orders.length > 0) {
    const customerIds = Array.from(
      new Set(orders.map((o) => o.customer_id).filter(Boolean) as string[])
    );
    let customersById: Record<string, CustomerLite> = {};

    if (customerIds.length > 0) {
      const { data: rawCustomers } = await (supabase as any)
        .from("customers" as any)
        .select("id,first_name,last_name,email")
        .in("id", customerIds);

      const customers = (rawCustomers ?? []) as CustomerLite[];
      customersById = Object.fromEntries(customers.map((c) => [c.id, c]));
    }

    ordersWithCustomer = orders.map((order) => {
      const c = order.customer_id ? customersById[order.customer_id] : undefined;
      const fullName =
        (c?.first_name?.trim() || "") +
        (c?.last_name ? ` ${c.last_name.trim()}` : "");
      return {
        ...order,
        customer_name: fullName.trim() || "-",
        customer_email: c?.email ?? null,
      };
    });
  }

  return NextResponse.json({ orders: ordersWithCustomer });
}
