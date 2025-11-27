import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const bodySchema = z.object({
  role: z.enum(["staff", "manager", "admin"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export const PATCH = async (
  request: Request,
  { params }: { params: { tenantUserId: string } },
) => {
  const ctx = await requireTenantRole(["admin"]);
  const supabase = createSupabaseServiceClient();

  const { data: targetUser, error: fetchError } = await supabase
    .from("tenant_users")
    .select("id,user_id")
    .eq("id", params.tenantUserId)
    .eq("tenant_id", ctx.tenantId)
    .maybeSingle();

  if (fetchError || !targetUser) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (targetUser.user_id === ctx.userId) {
    return NextResponse.json({ error: "Cannot modify your own role" }, { status: 400 });
  }

  const payload = await request.json();
  const parsed = bodySchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  if (!parsed.data.role && !parsed.data.status) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};

  if (parsed.data.role) {
    const { data: roleRecord, error: roleError } = await supabase
      .from("roles")
      .select("id")
      .eq("name", parsed.data.role)
      .maybeSingle();

    if (roleError || !roleRecord?.id) {
      return NextResponse.json({ error: "Role not found" }, { status: 400 });
    }
    updates.role_id = roleRecord.id;
  }

  if (parsed.data.status) {
    updates.status = parsed.data.status;
  }

  const { error } = await supabase
    .from("tenant_users")
    .update(updates)
    .eq("id", params.tenantUserId)
    .eq("tenant_id", ctx.tenantId);

  if (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to update user" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

