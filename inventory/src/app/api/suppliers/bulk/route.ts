import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { baseSupplierSchema } from "../route";

const bulkSchema = z.object({
  suppliers: z.array(baseSupplierSchema),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();
  const payload = await request.json();
  const parsed = bulkSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const records = parsed.data.suppliers.map((supplier) => ({
    tenant_id: ctx.tenantId,
    name: supplier.name,
    status: supplier.status ?? "active",
    category: supplier.category ?? null,
    compliance_expiry: supplier.compliance_expiry ? new Date(supplier.compliance_expiry).toISOString() : null,
    notes: supplier.notes ?? null,
    tags: supplier.tags ?? [],
    contact: supplier.contact ?? null,
  }));

  const { error } = await supabase.from("suppliers").insert(records);

  if (error) {
    return NextResponse.json({ error: "Unable to import suppliers" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, imported: records.length });
};

