import { NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/auth";
import { getInventoryAlerts } from "@/lib/data/alerts";

export const GET = async () => {
  const ctx = await requireTenantContext();

  try {
    const alerts = await getInventoryAlerts(ctx.tenantId);
    return NextResponse.json(alerts);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to load alerts" }, { status: 500 });
  }
};


