import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export interface ReceivingOptions {
  suppliers: Array<{ id: string; name: string }>;
  products: Array<{ id: string; sku: string; name: string; unit: string | null; barcode: string | null }>;
  locations: Array<{ id: string; label: string }>;
}

export const loadReceivingOptions = async (): Promise<ReceivingOptions> => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const [suppliers, products, locations] = await Promise.all([
    supabase
      .from("suppliers")
      .select("id, name")
      .eq("tenant_id", ctx.tenantId)
      .eq("status", "active")
      .order("name"),
    supabase
      .from("products")
      .select("id, name, sku, unit, barcode")
      .eq("tenant_id", ctx.tenantId)
      .order("sku"),
    supabase
      .from("locations")
      .select("id, label")
      .eq("tenant_id", ctx.tenantId)
      .in("type", ["mini-warehouse", "chiller"])
      .order("label"),
  ]);

  return {
    suppliers: suppliers.data ?? [],
    products: products.data ?? [],
    locations: locations.data ?? [],
  };
};


