import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  sku: z.string().min(1),
  name: z.string().min(2),
  description: z.string().optional(),
  unit: z.string().default("pcs"),
  min_stock: z.number().int().min(0).default(0),
  image_url: z.string().url().optional().or(z.literal("")),
  barcode: z.string().optional().or(z.literal("")),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const payload = await request.json();
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  const { error } = await supabase.from("products").insert({
    tenant_id: ctx.tenantId,
    sku: parsed.data.sku,
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    unit: parsed.data.unit,
    min_stock: parsed.data.min_stock,
    image_url: parsed.data.image_url || null,
    barcode: parsed.data.barcode || null,
  });

  if (error) {
    if (error.code === "23505") {
      // Check if it's SKU or barcode conflict
      if (error.message.includes("sku")) {
        return NextResponse.json(
          { error: "Product with this SKU already exists" },
          { status: 409 },
        );
      }
      if (error.message.includes("barcode")) {
        return NextResponse.json(
          { error: "Product with this barcode already exists" },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: "Product with this SKU or barcode already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Unable to create product" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

export const DELETE = async (request: Request) => {
  const ctx = await requireTenantContext();
  const searchParams = new URL(request.url).searchParams;
  const productId = searchParams.get("id");

  if (!productId) {
    return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  // Check if product has stock
  const { data: stock } = await supabase
    .from("stock_levels")
    .select("id")
    .eq("product_id", productId)
    .eq("tenant_id", ctx.tenantId)
    .limit(1);

  if (stock && stock.length > 0) {
    return NextResponse.json(
      { error: "Cannot delete product with existing stock. Please clear stock first." },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .eq("tenant_id", ctx.tenantId);

  if (error) {
    return NextResponse.json({ error: "Unable to delete product" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

export const PUT = async (request: Request) => {
  const ctx = await requireTenantContext();
  const payload = await request.json();
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const { id } = payload;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  const { error } = await supabase
    .from("products")
    .update({
      sku: parsed.data.sku,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      unit: parsed.data.unit,
      min_stock: parsed.data.min_stock,
      image_url: parsed.data.image_url || null,
      barcode: parsed.data.barcode || null,
    })
    .eq("id", id)
    .eq("tenant_id", ctx.tenantId);

  if (error) {
    if (error.code === "23505") {
      // Check if it's SKU or barcode conflict
      if (error.message.includes("sku")) {
        return NextResponse.json(
          { error: "Product with this SKU already exists" },
          { status: 409 },
        );
      }
      if (error.message.includes("barcode")) {
        return NextResponse.json(
          { error: "Product with this barcode already exists" },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: "Product with this SKU or barcode already exists" },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Unable to update product" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
};

