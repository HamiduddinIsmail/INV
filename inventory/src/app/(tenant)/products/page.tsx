import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { AddProductToggle } from "@/components/products/AddProductToggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductsList } from "@/components/products/ProductsList";
import { loadProductsWithStock } from "@/lib/data/products";

export default async function ProductsPage() {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const [productsWithStock, conversionsResult] = await Promise.all([
    loadProductsWithStock(),
    supabase
      .from("product_unit_conversions")
      .select("product_id, from_unit, to_unit, conversion_rate")
      .eq("tenant_id", ctx.tenantId)
      .order("from_unit"),
  ]);

  const conversions = conversionsResult.data ?? [];

  // Build conversions map by product_id
  const conversionsByProduct = new Map<string, Array<{ from_unit: string; to_unit: string; conversion_rate: number }>>();
  conversions.forEach((conv) => {
    if (!conversionsByProduct.has(conv.product_id)) {
      conversionsByProduct.set(conv.product_id, []);
    }
    conversionsByProduct.get(conv.product_id)!.push({
      from_unit: conv.from_unit,
      to_unit: conv.to_unit,
      conversion_rate: conv.conversion_rate,
    });
  });

  // Enrich products with conversion details
  const productsWithData = productsWithStock.map((product) => ({
    ...product,
    conversion_count: conversionsByProduct.get(product.id)?.length || 0,
    conversions: conversionsByProduct.get(product.id) || [],
  }));

  const isAdmin = ctx.role === "admin";

  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500">Manage your product catalog with SKUs and inventory settings.</p>
        </div>
        <div className="flex-shrink-0">
          <AddProductToggle isAdmin={isAdmin} />
        </div>
      </div>

      <Card className="w-full min-w-0">
        <CardHeader>
          <CardTitle>All products</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="p-6">
            <ProductsList products={productsWithData} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

