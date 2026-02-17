import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/service-client";

const ALLOWED_ROLES = ["super_admin","admin", "collaborateur","owner",];

export async function POST(request: Request) {
  try {
    const { email, role } = await request.json();

    if (!email || !role || !ALLOWED_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Email et role ('admin' ou 'collaborateur') requis" },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers();

    if (listError) return NextResponse.json({ error: listError }, { status: 500 });

    const user = users.find((u) => u.email === email);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Merge ancien metadata et nouveau rôle pour ne rien écraser
    const newMeta = { ...(user.user_metadata ?? {}), role };

    const { data: updated, error: updateError } = await supabase.auth.admin.updateUserById(user.id, {
      user_metadata: newMeta
    });

    if (updateError) return NextResponse.json({ error: updateError }, { status: 500 });

    return NextResponse.json({
      success: true,
      user: {
        email: updated?.user?.email,
        user_metadata: updated?.user?.user_metadata
      }
    });
  } catch (e) {
    return NextResponse.json({ error: "Unexpected error: " + (e as any)?.message }, { status: 500 });
  }
}
