import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const loadReports = async () => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("tenant_id", ctx.tenantId)
    .eq("status", "active")
    .maybeSingle();

  if (!subscription) {
    return { permitted: false };
  }

  const [stock, movements] = await Promise.all([
    supabase.from("stock_on_hand").select("*").eq("tenant_id", ctx.tenantId),
    supabase
      .from("stock_movements")
      .select("*")
      .eq("tenant_id", ctx.tenantId)
      .order("occurred_at", { ascending: false })
      .limit(50),
  ]);

  return {
    permitted: true,
    stock: stock.data ?? [],
    movements: movements.data ?? [],
  };
};


