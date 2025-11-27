import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const schema = z.object({
  supplierId: z.string().uuid(),
  productId: z.string().uuid(),
  batchNo: z.string().min(1).optional(),
  quantity: z.number().int().positive(),
  unit: z.string().min(1), // Unit for receiving
  expiryDate: z.string().optional(),
  manufacturedDate: z.string().optional(),
  locationId: z.string().uuid(),
  receivingDate: z.string().optional(),
});

export const POST = async (request: Request) => {
  const ctx = await requireTenantContext();
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  try {
    const payload = parsed.data;
    
    // Get product to verify unit
    const { data: product } = await supabase
      .from("products")
      .select("unit")
      .eq("id", payload.productId)
      .eq("tenant_id", ctx.tenantId)
      .single();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Auto-generate batch number if not provided
    // Format: A00001, A00002, ..., A99999, B00001, etc.
    let batchNo = payload.batchNo;
    if (!batchNo || batchNo.trim() === "") {
      // Get the next batch number for this product
      const { data: batches } = await supabase
        .from("product_batches")
        .select("batch_no")
        .eq("tenant_id", ctx.tenantId)
        .eq("product_id", payload.productId)
        .order("received_at", { ascending: false });

      let nextPrefix = "A";
      let nextNumber = 1;

      if (batches && batches.length > 0) {
        const parsedBatches = batches
          .map((b) => {
            // Match format: A00001, B00002, etc. or just numeric (for backward compatibility)
            const letterMatch = b.batch_no?.match(/^([A-Z])(\d+)$/);
            if (letterMatch) {
              return {
                prefix: letterMatch[1],
                number: parseInt(letterMatch[2], 10),
              };
            }
            // Backward compatibility: numeric only (treat as A prefix)
            const numericMatch = b.batch_no?.match(/^(\d+)$/);
            if (numericMatch) {
              return {
                prefix: "A",
                number: parseInt(numericMatch[1], 10),
              };
            }
            return null;
          })
          .filter((b): b is { prefix: string; number: number } => b !== null);

        if (parsedBatches.length > 0) {
          // Sort by prefix (A < B < C...) then by number
          parsedBatches.sort((a, b) => {
            if (a.prefix !== b.prefix) {
              return a.prefix.localeCompare(b.prefix);
            }
            return b.number - a.number; // Descending by number
          });

          const latestBatch = parsedBatches[0];
          nextPrefix = latestBatch.prefix;
          nextNumber = latestBatch.number + 1;

          // If number exceeds 99999, increment prefix and reset number
          if (nextNumber > 99999) {
            const nextPrefixCode = nextPrefix.charCodeAt(0) + 1;
            if (nextPrefixCode > 90) {
              // Z reached, wrap to A (or you could throw an error)
              nextPrefix = "A";
            } else {
              nextPrefix = String.fromCharCode(nextPrefixCode);
            }
            nextNumber = 1;
          }
        }
      }

      // Format as prefix + 5-digit padded number (A00001, A00002, etc.)
      batchNo = `${nextPrefix}${String(nextNumber).padStart(5, "0")}`;
    }

    const baseUnit = product.unit || "pcs";
    const receivingUnit = payload.unit;

    // Verify unit is valid (either base unit or has a conversion path to/from base unit)
    if (receivingUnit !== baseUnit) {
      // Check if there's a conversion path (direct or through base unit)
      const { data: directToBase } = await supabase
        .from("product_unit_conversions")
        .select("conversion_rate")
        .eq("product_id", payload.productId)
        .eq("from_unit", receivingUnit)
        .eq("to_unit", baseUnit)
        .eq("tenant_id", ctx.tenantId)
        .single();

      const { data: directFromBase } = await supabase
        .from("product_unit_conversions")
        .select("conversion_rate")
        .eq("product_id", payload.productId)
        .eq("from_unit", baseUnit)
        .eq("to_unit", receivingUnit)
        .eq("tenant_id", ctx.tenantId)
        .single();

      // Check if there's any conversion involving this unit (for indirect paths)
      const { data: anyConversion } = await supabase
        .from("product_unit_conversions")
        .select("id")
        .eq("product_id", payload.productId)
        .eq("tenant_id", ctx.tenantId)
        .or(`from_unit.eq.${receivingUnit},to_unit.eq.${receivingUnit}`)
        .limit(1);

      if (!directToBase && !directFromBase && !anyConversion) {
        return NextResponse.json(
          { error: `No conversion path found for unit "${receivingUnit}". Please add a conversion in product settings.` },
          { status: 400 },
        );
      }
    }

    const { data: batch, error: batchError } = await supabase
      .from("product_batches")
      .insert({
        tenant_id: ctx.tenantId,
        product_id: payload.productId,
        supplier_id: payload.supplierId,
        batch_no: batchNo,
        expiry_date: payload.expiryDate,
        manufactured_date: payload.manufacturedDate,
        received_at: payload.receivingDate ?? new Date().toISOString(),
        qty_received: payload.quantity,
        qty_available: payload.quantity,
        unit: receivingUnit,
      })
      .select("*")
      .single();

    if (batchError || !batch) {
      throw batchError;
    }

    // Check if stock level already exists for this batch/location/unit
    const { data: existingStock } = await supabase
      .from("stock_levels")
      .select("id, quantity")
      .eq("tenant_id", ctx.tenantId)
      .eq("product_id", payload.productId)
      .eq("location_id", payload.locationId)
      .eq("batch_id", batch.id)
      .eq("unit", receivingUnit)
      .maybeSingle();

    if (existingStock) {
      // Update existing stock by adding the new quantity
      const { error: stockError } = await supabase
        .from("stock_levels")
        .update({
          quantity: existingStock.quantity + payload.quantity,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingStock.id);

      if (stockError) {
        throw stockError;
      }
    } else {
      // Insert new stock level
      const { error: stockError } = await supabase.from("stock_levels").insert({
        tenant_id: ctx.tenantId,
        product_id: payload.productId,
        location_id: payload.locationId,
        batch_id: batch.id,
        quantity: payload.quantity,
        unit: receivingUnit,
      });

      if (stockError) {
        throw stockError;
      }
    }

    await supabase.from("stock_movements").insert({
      tenant_id: ctx.tenantId,
      product_id: payload.productId,
      batch_id: batch.id,
      to_location: payload.locationId,
      quantity: payload.quantity,
      unit: receivingUnit,
      direction: "inbound",
      actor: ctx.userId,
      metadata: {
        method: "qr-receive",
      },
    });

    return NextResponse.json({ ok: true, batchId: batch.id });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Unable to record receiving" },
      { status: 500 },
    );
  }
};


