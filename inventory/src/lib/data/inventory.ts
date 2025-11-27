import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export interface BatchPlacement {
  id: string;
  batch_no: string;
  qty_available: number;
  product: { sku: string; name: string };
  expiry_date?: string | null;
  location?: { id: string; label: string } | null;
}

export const loadStorageView = async () => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const { data: locations } = await supabase
    .from("locations")
    .select("id, label, code, type")
    .eq("tenant_id", ctx.tenantId)
    .order("label");

  return {
    locations: locations ?? [],
  };
};

export const loadDispatchView = async () => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const [stock, suppliers, shelves] = await Promise.all([
    supabase
      .from("stock_levels")
      .select(
        `
        id,
        batch_id,
        quantity,
        product:products(
          id,
          sku,
          name,
          supplier_id
        ),
        batch:product_batches(
          id,
          batch_no,
          expiry_date
        ),
        location:locations(id, label, type)
      `,
      )
      .eq("tenant_id", ctx.tenantId)
      .order("updated_at", { ascending: false })
      .limit(250),
    supabase
      .from("suppliers")
      .select("id, name")
      .eq("tenant_id", ctx.tenantId)
      .order("name"),
    supabase
      .from("locations")
      .select("id, label")
      .eq("tenant_id", ctx.tenantId)
      .eq("type", "shelf")
      .order("label"),
  ]);

  if (stock.error) {
    console.error("Failed to load dispatch stock", stock.error);
    throw new Error(stock.error.message);
  }

  if (suppliers.error) {
    console.error("Failed to load suppliers for dispatch", suppliers.error);
  }

  return {
    stock: stock.data ?? [],
    suppliers: suppliers.data ?? [],
    shelves: shelves.data ?? [],
  };
};


