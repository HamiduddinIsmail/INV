import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const statusEnum = z.enum(["active", "on_hold", "archived"]);

export const baseSupplierSchema = z.object({
  name: z.string().min(2),
  status: statusEnum.default("active"),
  category: z.string().optional().nullable(),
  compliance_expiry: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  contact: z
    .object({
      phone: z.string().optional(),
      email: z.string().email().optional(),
      address: z.string().optional(),
      pic: z.string().optional(),
    })
    .optional()
    .nullable(),
});

const buildRecord = (tenantId: string, payload: z.infer<typeof baseSupplierSchema>) => ({
  tenant_id: tenantId,
  name: payload.name,
  status: payload.status ?? "active",
  category: payload.category ?? null,
  compliance_expiry: payload.compliance_expiry ? new Date(payload.compliance_expiry).toISOString() : null,
  notes: payload.notes ?? null,
  tags: payload.tags ?? [],
  contact: payload.contact ?? null,
});

export const GET = async (request: Request) => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const searchParams = new URL(request.url).searchParams;
  const search = searchParams.get("search")?.trim() ?? "";
  const statusFilter = searchParams.get("status") ?? "all";
  const limit = Math.min(Number(searchParams.get("limit") ?? 20), 100);
  const page = Math.max(Number(searchParams.get("page") ?? 1), 1);
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("suppliers")
    .select("*", { count: "exact" })
    .eq("tenant_id", ctx.tenantId);

  if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  if (search) {
    const wildcard = `%${search}%`;
    query = query.or(
      `name.ilike.${wildcard},contact->>phone.ilike.${wildcard},contact->>email.ilike.${wildcard},category.ilike.${wildcard}`,
    );
  }

  const { data, count, error } = await query.order("name").range(from, to);

  if (error) {
    return NextResponse.json({ error: "Unable to load suppliers" }, { status: 500 });
  }

  const supplierIds = (data ?? []).map((supplier) => supplier.id);
  const metricsMap = new Map<string, { last_received_at: string | null; total_receivings: number }>();

  if (supplierIds.length > 0) {
    const { data: metrics, error: metricsError } = await supabase
      .from("product_batches")
      .select("supplier_id, received_at")
      .in("supplier_id", supplierIds)
      .eq("tenant_id", ctx.tenantId);

    if (metricsError) {
      return NextResponse.json({ error: "Unable to load supplier metrics" }, { status: 500 });
    }

    metrics?.forEach((row) => {
      if (!row.supplier_id) return;
      const existing = metricsMap.get(row.supplier_id) ?? { last_received_at: null, total_receivings: 0 };
      const receivedAt = row.received_at ? new Date(row.received_at).toISOString() : null;
      if (!existing.last_received_at || (receivedAt && receivedAt > existing.last_received_at)) {
        existing.last_received_at = receivedAt;
      }
      existing.total_receivings += 1;
      metricsMap.set(row.supplier_id, existing);
    });
  }

  const enriched = (data ?? []).map((supplier) => ({
    ...supplier,
    metrics: metricsMap.get(supplier.id) ?? { last_received_at: null, total_receivings: 0 },
  }));

  return NextResponse.json({
    data: enriched,
    total: count ?? 0,
    page,
    pageSize: limit,
  });
};

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const payload = await request.json();
  const parsed = baseSupplierSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  const { error } = await supabase.from("suppliers").insert(buildRecord(ctx.tenantId, parsed.data));

  if (error) {
    return NextResponse.json({ error: "Unable to create supplier" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

