import { NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const GET = async (request: Request) => {
  const ctx = await requireTenantContext();
  const searchParams = new URL(request.url).searchParams;
  const productId = searchParams.get("productId");
  const batchNo = searchParams.get("batchNo");

  if (!productId || !batchNo) {
    return NextResponse.json({ error: "Product ID and batch number are required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  const { data, error } = await supabase
    .from("product_batches")
    .select("id")
    .eq("product_id", productId)
    .eq("batch_no", batchNo)
    .eq("tenant_id", ctx.tenantId)
    .limit(1);

  if (error) {
    return NextResponse.json({ error: "Unable to check batch" }, { status: 500 });
  }

  return NextResponse.json({ exists: (data?.length ?? 0) > 0 });
};

