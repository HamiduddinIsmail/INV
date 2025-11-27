import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const conversionSchema = z.object({
  from_unit: z.string().min(1),
  to_unit: z.string().min(1),
  conversion_rate: z.number().positive(),
});

export const GET = async (
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) => {
  const ctx = await requireTenantContext();
  const { productId } = await params;
  const supabase = createSupabaseServiceClient();

  const { data, error } = await supabase
    .from("product_unit_conversions")
    .select("*")
    .eq("tenant_id", ctx.tenantId)
    .eq("product_id", productId)
    .order("from_unit");

  if (error) {
    return NextResponse.json({ error: "Unable to fetch conversions" }, { status: 500 });
  }

  return NextResponse.json({ conversions: data ?? [] });
};

export const POST = async (
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) => {
  const ctx = await requireTenantContext();
  const { productId } = await params;
  const payload = await request.json();
  const parsed = conversionSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  // Verify product belongs to tenant
  const { data: product } = await supabase
    .from("products")
    .select("id, unit")
    .eq("id", productId)
    .eq("tenant_id", ctx.tenantId)
    .single();

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  // Don't allow same unit conversion
  if (parsed.data.from_unit === parsed.data.to_unit) {
    return NextResponse.json(
      { error: "From unit and to unit cannot be the same" },
      { status: 400 },
    );
  }

  // Enforce unit = 1 pcs rule (lowest breakdown)
  if (
    (parsed.data.from_unit === "unit" && parsed.data.to_unit === "pcs") ||
    (parsed.data.from_unit === "pcs" && parsed.data.to_unit === "unit")
  ) {
    if (parsed.data.conversion_rate !== 1) {
      return NextResponse.json(
        { error: "1 unit must always equal 1 pcs (lowest breakdown). Conversion rate must be 1." },
        { status: 400 },
      );
    }
  }

  const { error } = await supabase.from("product_unit_conversions").insert({
    tenant_id: ctx.tenantId,
    product_id: productId,
    from_unit: parsed.data.from_unit,
    to_unit: parsed.data.to_unit,
    conversion_rate: parsed.data.conversion_rate,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Conversion for this unit already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Unable to create conversion" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

export const DELETE = async (
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) => {
  const ctx = await requireTenantContext();
  const { productId } = await params;
  const searchParams = new URL(request.url).searchParams;
  const conversionId = searchParams.get("id");

  if (!conversionId) {
    return NextResponse.json({ error: "Conversion ID is required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  const { error } = await supabase
    .from("product_unit_conversions")
    .delete()
    .eq("id", conversionId)
    .eq("tenant_id", ctx.tenantId)
    .eq("product_id", productId);

  if (error) {
    return NextResponse.json({ error: "Unable to delete conversion" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

