import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  productId: z.string().uuid(),
  fromLocationId: z.string().uuid(),
  toLocationId: z.string().uuid(),
  quantity: z.number().int().positive(),
  batchId: z.string().uuid().optional().nullable(),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  const { productId, fromLocationId, toLocationId, quantity, batchId } = parsed.data;

  try {
    if (batchId) {
      const { data: stockLevel, error } = await supabase
        .from("stock_levels")
        .select("id, quantity, batch_id, unit")
        .eq("tenant_id", ctx.tenantId)
        .eq("product_id", productId)
        .eq("location_id", fromLocationId)
        .eq("batch_id", batchId)
        .maybeSingle();

      if (error || !stockLevel) {
        return NextResponse.json({ error: "Batch not found at source location" }, { status: 400 });
      }

      if ((stockLevel.quantity ?? 0) < quantity) {
        return NextResponse.json(
          { error: "Insufficient quantity in selected batch" },
          { status: 400 },
        );
      }

      await supabase.rpc("adjust_stock_level", {
        p_tenant_id: ctx.tenantId,
        p_product_id: productId,
        p_batch_id: stockLevel.batch_id,
        p_from_location: fromLocationId,
        p_to_location: toLocationId,
        p_quantity: quantity,
        p_actor: ctx.userId,
      });

      return NextResponse.json({ ok: true });
    }

    const { data: fifoBatches, error } = await supabase
      .from("stock_levels")
      .select(
        "id, quantity, batch_id, product_batches(expiry_date, received_at)",
      )
      .eq("tenant_id", ctx.tenantId)
      .eq("product_id", productId)
      .eq("location_id", fromLocationId);

    if (error) {
      throw error;
    }

    type FifoEntry = {
      quantity: number | null;
      batch_id: string | null;
      product_batches?: { expiry_date?: string | null; received_at?: string | null } | null;
    };

    const ordered = ((fifoBatches ?? []) as FifoEntry[]).sort((a, b) => {
      const dateA =
        new Date(a.product_batches?.expiry_date ?? a.product_batches?.received_at ?? 0)
          .getTime();
      const dateB =
        new Date(b.product_batches?.expiry_date ?? b.product_batches?.received_at ?? 0)
          .getTime();
      return dateA - dateB;
    });

    let remaining = quantity;
    const updates: Array<{ batchId: string | null; moveQty: number }> = [];

    for (const entry of ordered) {
      if (remaining <= 0) break;
      if (!entry.quantity || entry.quantity <= 0) continue;

      const moveQty = Math.min(entry.quantity, remaining);
      remaining -= moveQty;

      updates.push({
        batchId: entry.batch_id,
        moveQty,
      });
    }

    if (remaining > 0) {
      return NextResponse.json(
        { error: "Insufficient stock at source location" },
        { status: 400 },
      );
    }

    for (const update of updates) {
      await supabase.rpc("adjust_stock_level", {
        p_tenant_id: ctx.tenantId,
        p_product_id: productId,
        p_batch_id: update.batchId,
        p_from_location: fromLocationId,
        p_to_location: toLocationId,
        p_quantity: update.moveQty,
        p_actor: ctx.userId,
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to move inventory" },
      { status: 500 },
    );
  }
};


