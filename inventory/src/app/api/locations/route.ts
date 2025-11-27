import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  label: z.string().min(2),
  type: z.enum(["mini-warehouse", "shelf", "chiller"]),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const payload = await request.json();
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  // Auto-generate code based on type and sequence
  // Format: "Shelf 001", "Mini-warehouse 001", "Chiller 001"
  const typeLabel = parsed.data.type === "mini-warehouse" 
    ? "Mini-warehouse" 
    : parsed.data.type.charAt(0).toUpperCase() + parsed.data.type.slice(1);

  // Get the highest sequence number for this type
  const { data: existingLocations } = await supabase
    .from("locations")
    .select("code")
    .eq("tenant_id", ctx.tenantId)
    .eq("type", parsed.data.type)
    .like("code", `${typeLabel} %`)
    .order("code", { ascending: false })
    .limit(1);

  let nextNumber = 1;
  if (existingLocations && existingLocations.length > 0) {
    // Extract number from code like "Shelf 001" or "Mini-warehouse 023"
    const lastCode = existingLocations[0].code;
    const match = lastCode.match(/\d+$/);
    if (match) {
      nextNumber = parseInt(match[0], 10) + 1;
    }
  }

  // Format as "Shelf 001", "Mini-warehouse 001", "Chiller 001"
  const code = `${typeLabel} ${String(nextNumber).padStart(3, "0")}`;

  const { error } = await supabase.from("locations").insert({
    tenant_id: ctx.tenantId,
    code: code,
    label: parsed.data.label,
    type: parsed.data.type,
  });

  if (error) {
    return NextResponse.json({ error: "Unable to create location" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, code });
};


