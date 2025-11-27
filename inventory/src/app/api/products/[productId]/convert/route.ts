import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  from_unit: z.string().min(1),
  to_unit: z.string().min(1),
  quantity: z.number().positive(),
});

export const POST = async (
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) => {
  const ctx = await requireTenantContext();
  const { productId } = await params;
  const payload = await request.json();
  const parsed = schema.safeParse(payload);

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

  const { from_unit, to_unit, quantity } = parsed.data;

  // If same unit, no conversion needed
  if (from_unit === to_unit) {
    return NextResponse.json({ converted_quantity: quantity });
  }

  // Use the database function for conversion (handles multi-step conversions)
  const { data, error: funcError } = await supabase.rpc("convert_product_unit", {
    p_product_id: productId,
    p_from_unit: from_unit,
    p_to_unit: to_unit,
    p_quantity: quantity,
  });

  if (funcError) {
    // Fallback: try direct conversion lookup
    const { data: directConversion } = await supabase
      .from("product_unit_conversions")
      .select("conversion_rate")
      .eq("product_id", productId)
      .eq("from_unit", from_unit)
      .eq("to_unit", to_unit)
      .single();

    if (directConversion) {
      return NextResponse.json({
        converted_quantity: quantity * directConversion.conversion_rate,
      });
    }

    // Try reverse conversion
    const { data: reverseConversion } = await supabase
      .from("product_unit_conversions")
      .select("conversion_rate")
      .eq("product_id", productId)
      .eq("from_unit", to_unit)
      .eq("to_unit", from_unit)
      .single();

    if (reverseConversion) {
      return NextResponse.json({
        converted_quantity: quantity / reverseConversion.conversion_rate,
      });
    }

    return NextResponse.json(
      { error: `No conversion found from ${from_unit} to ${to_unit}` },
      { status: 404 },
    );
  }

  return NextResponse.json({ converted_quantity: data });
};

