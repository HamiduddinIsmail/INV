import { addDays } from "date-fns";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export interface AlertSummary {
  lowStock: Array<{ sku: string; name: string; quantity: number; minStock: number }>;
  expiring: Array<{ sku: string; name: string; expiryDate: string; qty: number }>;
}

export const getInventoryAlerts = async (tenantId: string): Promise<AlertSummary> => {
  const supabase = createSupabaseServiceClient();
  const { data: products } = await supabase
    .from("products")
    .select("id, name, sku, min_stock, product_batches(expiry_date, qty_available)")
    .eq("tenant_id", tenantId);

  const lowStock = [];
  const expiring = [];
  const today = new Date();
  const expiryThreshold = addDays(today, 30);

  for (const product of products ?? []) {
    const qty = (product.product_batches ?? []).reduce(
      (sum, batch) => sum + (batch?.qty_available ?? 0),
      0,
    );

    if (product.min_stock && qty < product.min_stock) {
      lowStock.push({
        sku: product.sku,
        name: product.name,
        quantity: qty,
        minStock: product.min_stock,
      });
    }

    for (const batch of product.product_batches ?? []) {
      if (!batch?.expiry_date) continue;
      const expiresAt = new Date(batch.expiry_date);
      if (expiresAt <= expiryThreshold) {
        expiring.push({
          sku: product.sku,
          name: product.name,
          expiryDate: batch.expiry_date,
          qty: batch.qty_available,
        });
      }
    }
  }

  return { lowStock, expiring };
};


