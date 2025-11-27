import { NextResponse } from "next.server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { baseSupplierSchema } from "../route";

const paramsSchema = z.object({
  supplierId: z.string().uuid(),
});

export const PUT = async (
  request: Request,
  { params }: { params: { supplierId: string } },
) => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();
  const { supplierId } = paramsSchema.parse(params);

  const payload = await request.json();
  const parsed = baseSupplierSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const record = {
    name: parsed.data.name,
    status: parsed.data.status ?? "active",
    category: parsed.data.category ?? null,
    compliance_expiry: parsed.data.compliance_expiry ? new Date(parsed.data.compliance_expiry).toISOString() : null,
    notes: parsed.data.notes ?? null,
    tags: parsed.data.tags ?? [],
    contact: parsed.data.contact ?? null,
  };

  const { error } = await supabase
    .from("suppliers")
    .update(record)
    .eq("id", supplierId)
    .eq("tenant_id", ctx.tenantId);

  if (error) {
    return NextResponse.json({ error: "Unable to update supplier" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

export const DELETE = async (
  request: Request,
  { params }: { params: { supplierId: string } },
) => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();
  const { supplierId } = paramsSchema.parse(params);
  const searchParams = new URL(request.url).searchParams;
  const hard = searchParams.get("hard") === "true";

  if (hard) {
    const { error } = await supabase.from("suppliers").delete().eq("id", supplierId).eq("tenant_id", ctx.tenantId);
    if (error) {
      return NextResponse.json({ error: "Unable to delete supplier" }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  const { error } = await supabase
    .from("suppliers")
    .update({ status: "archived" })
    .eq("id", supplierId)
    .eq("tenant_id", ctx.tenantId);

  if (error) {
    return NextResponse.json({ error: "Unable to archive supplier" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

