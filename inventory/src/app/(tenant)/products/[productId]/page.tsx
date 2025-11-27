import Link from "next/link";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { UnitConversions } from "@/components/products/UnitConversions";
import { ProductEditForm } from "@/components/products/ProductEditForm";
import { StockByLocationComponent } from "@/components/products/StockByLocation";
import { loadProductStockByLocation } from "@/lib/data/products";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/lib/styles";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const ctx = await requireTenantContext();
  const { productId } = await params;
  const supabase = createSupabaseServiceClient();

  const { data: product } = await supabase
    .from("products")
    .select("*")
    .eq("id", productId)
    .eq("tenant_id", ctx.tenantId)
    .single();

  if (!product) {
    notFound();
  }

  const [conversions, stockByLocation] = await Promise.all([
    supabase
      .from("product_unit_conversions")
      .select("*")
      .eq("product_id", productId)
      .eq("tenant_id", ctx.tenantId)
      .order("from_unit"),
    loadProductStockByLocation(productId),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{product.name}</h1>
          <div className="mt-1 flex items-center gap-4 text-sm text-slate-500">
            <span>SKU: {product.sku}</span>
            {product.barcode && (
              <span className="font-mono">Barcode: {product.barcode}</span>
            )}
          </div>
        </div>
        <Link href="/products" className={buttonVariants("secondary")}>
          ← Back to Products
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Edit Product</CardTitle>
          </CardHeader>
          <CardContent>
            <ProductEditForm product={product} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unit Conversions</CardTitle>
            <p className="text-xs text-slate-500 mt-1">
              View and manage unit conversions for this product. Conversions allow you to receive and track inventory in different units.
            </p>
          </CardHeader>
          <CardContent>
            <UnitConversions
              productId={productId}
              baseUnit={product.unit || "pcs"}
              conversions={conversions.data ?? []}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock by Location & Batch</CardTitle>
          <p className="text-xs text-slate-500 mt-1">
            View current stock levels broken down by batch and location. See exactly where each batch is stored.
          </p>
        </CardHeader>
        <CardContent>
          <StockByLocationComponent
            stock={stockByLocation}
            baseUnit={product.unit || "pcs"}
            conversions={conversions.data ?? []}
          />
        </CardContent>
      </Card>
    </div>
  );
}

