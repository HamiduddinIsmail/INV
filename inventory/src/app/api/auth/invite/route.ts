import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  email: z.string().email(),
  role: z.enum(["staff", "manager", "admin"]).default("staff"),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();

  if (!["manager", "admin"].includes(ctx.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  try {
    const { data: role } = await supabase
      .from("roles")
      .select("id")
      .eq("name", parsed.data.role)
      .maybeSingle();

    if (!role?.id) {
      throw new Error("Role not found");
    }

    const invite = await supabase.auth.admin.inviteUserByEmail(parsed.data.email, {
      data: {
        tenantId: ctx.tenantId,
        role: parsed.data.role,
      },
    });

    if (invite.error) {
      throw invite.error;
    }

    await supabase.from("tenant_users").insert({
      tenant_id: ctx.tenantId,
      user_id: invite.data?.user?.id ?? null,
      email: parsed.data.email,
      role_id: role.id,
      status: invite.data?.user?.id ? "active" : "invited",
      invited_by: ctx.userId,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to send invite" }, { status: 500 });
  }
};


