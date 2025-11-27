import { NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const GET = async () => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  try {
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("tenant_id", ctx.tenantId)
      .eq("status", "active")
      .maybeSingle();

    if (!subscription) {
      return NextResponse.json(
        { error: "Reports are behind a paid subscription." },
        { status: 402 },
      );
    }

    const { data: stock } = await supabase
      .from("stock_on_hand")
      .select("*")
      .eq("tenant_id", ctx.tenantId);

    const { data: movements } = await supabase
      .from("stock_movements")
      .select("*")
      .eq("tenant_id", ctx.tenantId)
      .order("occurred_at", { ascending: false })
      .limit(100);

    return NextResponse.json({
      stockOnHand: stock ?? [],
      recentMovements: movements ?? [],
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to load reports" },
      { status: 500 },
    );
  }
};


