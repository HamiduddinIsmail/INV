import { NextResponse } from "next/server";
import { requireTenantContext } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export const GET = async (request: Request) => {
  const ctx = await requireTenantContext();
  const searchParams = new URL(request.url).searchParams;
  const productId = searchParams.get("productId");

  if (!productId) {
    return NextResponse.json({ error: "Product ID is required" }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();

  // Get all batch numbers for this product, sorted to find the highest number
  const { data: batches, error } = await supabase
    .from("product_batches")
    .select("batch_no")
    .eq("tenant_id", ctx.tenantId)
    .eq("product_id", productId)
    .order("received_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Unable to get next batch number" }, { status: 500 });
  }

  // Find the highest batch number
  // Format: A00001, A00002, ..., A99999, B00001, B00002, etc.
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
          // For now, we'll wrap to A
          nextPrefix = "A";
        } else {
          nextPrefix = String.fromCharCode(nextPrefixCode);
        }
        nextNumber = 1;
      }
    }
  }

  // Format as prefix + 5-digit padded number (A00001, A00002, etc.)
  const formattedBatchNo = `${nextPrefix}${String(nextNumber).padStart(5, "0")}`;

  return NextResponse.json({ batchNo: formattedBatchNo });
};

