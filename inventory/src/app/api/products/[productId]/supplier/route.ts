import { NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const GET = async (
  request: Request,
  { params }: { params: Promise<{ productId: string }> },
) => {
  const ctx = await requireTenantContext();
  const { productId } = await params;

  if (!productId) {
    return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  // First, check if product has a primary supplier_id set
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("supplier_id")
    .eq("id", productId)
    .eq("tenant_id", ctx.tenantId)
    .maybeSingle();

  if (productError) {
    return NextResponse.json({ error: "Unable to get product" }, { status: 500 });
  }

  // If product has a supplier_id, use it
  if (product?.supplier_id) {
    return NextResponse.json({ supplierId: product.supplier_id });
  }

  // Fallback: Get the most recent supplier from product_batches
  const { data: batch, error: batchError } = await supabase
    .from("product_batches")
    .select("supplier_id")
    .eq("tenant_id", ctx.tenantId)
    .eq("product_id", productId)
    .not("supplier_id", "is", null)
    .order("received_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (batchError) {
    return NextResponse.json({ error: "Unable to get supplier" }, { status: 500 });
  }

  return NextResponse.json({ supplierId: batch?.supplier_id || null });
};

