import { NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

type CsvRow = Record<string, string | number | null | undefined>;

const toCsv = (rows: CsvRow[]) => {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const headerRow = headers.join(",");
  const dataRows = rows.map((row) =>
    headers
      .map((key) => {
        const value = row[key];
        if (value === null || value === undefined) return "";
        const str = String(value).replace(/"/g, '""');
        return /[",\n]/.test(str) ? `"${str}"` : str;
      })
      .join(","),
  );
  return [headerRow, ...dataRows].join("\n");
};

export const GET = async () => {
  const ctx = await requireTenantContext();
  const supabase = createSupabaseServiceClient();

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("tenant_id", ctx.tenantId)
    .eq("status", "active")
    .maybeSingle();

  if (!subscription) {
    return NextResponse.json({ error: "Reports locked" }, { status: 402 });
  }

  const { data: stock } = await supabase
    .from("stock_on_hand")
    .select("*")
    .eq("tenant_id", ctx.tenantId);

  const csv = toCsv(
    (stock ?? []).map((row) => ({
      sku: row.sku,
      quantity: row.quantity,
    })),
  );

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": "attachment; filename=stock_on_hand.csv",
    },
  });
};


