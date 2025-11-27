import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { requireTenantContext } from "@/lib/auth";
import { getInventoryAlerts } from "@/lib/data/alerts";

export interface DashboardData {
  stockSummary: Array<{ sku: string; quantity: number; unit: string }>;
  alerts: {
    lowStock: Array<{ sku: string; quantity: number; minStock: number }>;
    expiring: Array<{ sku: string; expiryDate: string; qty: number }>;
  };
  recentBatches: Array<{
    id: string;
    batch_no: string;
    qty_available: number;
    expiry_date?: string | null;
    product?: { sku: string; name: string } | null;
  }>;
}

export const loadDashboard = async (): Promise<DashboardData> => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const [stockResult, alerts, batchesResult] = await Promise.all([
    supabase
      .from("product_stock_totals")
      .select("sku, total_stock_base_units, base_unit")
      .eq("tenant_id", ctx.tenantId),
    getInventoryAlerts(ctx.tenantId),
    supabase
      .from("product_batches")
      .select("id, batch_no, qty_available, expiry_date, product:products(sku, name)")
      .eq("tenant_id", ctx.tenantId)
      .order("received_at", { ascending: false })
      .limit(10),
  ]);

  return {
    stockSummary: (stockResult.data ?? []).map((row) => ({
      sku: row.sku,
      quantity: Math.round(Number(row.total_stock_base_units) || 0),
      unit: row.base_unit || "pcs",
    })),
    alerts,
    recentBatches: batchesResult.data ?? [],
  };
};


