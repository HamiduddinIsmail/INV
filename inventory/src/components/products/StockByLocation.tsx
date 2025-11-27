"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { StockByLocation } from "@/lib/data/products";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { ProductUnitConversion } from "@/types/database";
import { Button } from "@/components/ui/button";

interface Props {
  stock: StockByLocation[];
  baseUnit: string;
  conversions: ProductUnitConversion[];
}

export const StockByLocationComponent = ({ stock, baseUnit, conversions }: Props) => {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    router.refresh();
    // Reset refreshing state after a short delay
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  if (!stock || stock.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-sm text-slate-500">
        No stock available for this product.
      </div>
    );
  }

  // Build conversion map for quick lookup
  const conversionMap = new Map<string, number>();
  conversions.forEach((conv) => {
    // Store both directions: from->to and to->from
    conversionMap.set(`${conv.from_unit}->${conv.to_unit}`, conv.conversion_rate);
    conversionMap.set(`${conv.to_unit}->${conv.from_unit}`, 1.0 / conv.conversion_rate);
  });

  // Helper function to convert quantity to base unit
  const convertToBaseUnit = (quantity: number, unit: string | null): number => {
    if (!unit || unit === baseUnit) {
      return quantity;
    }

    // Try direct conversion: unit -> baseUnit
    const directRate = conversionMap.get(`${unit}->${baseUnit}`);
    if (directRate !== undefined) {
      return quantity * directRate;
    }

    // Try reverse conversion: baseUnit -> unit, then invert
    const reverseRate = conversionMap.get(`${baseUnit}->${unit}`);
    if (reverseRate !== undefined) {
      return quantity / reverseRate;
    }

    // No conversion found, return original (assume already in base unit)
    return quantity;
  };

  // Group stock by batch
  const stockByBatch = new Map<string | null, StockByLocation[]>();
  stock.forEach((item) => {
    const batchKey = item.batch_id || "no-batch";
    if (!stockByBatch.has(batchKey)) {
      stockByBatch.set(batchKey, []);
    }
    stockByBatch.get(batchKey)!.push(item);
  });

  // Calculate totals per batch (in base unit)
  const batchTotals = new Map<string | null, number>();
  stockByBatch.forEach((items, batchKey) => {
    const total = items.reduce((sum, item) => {
      const quantityInBaseUnit = convertToBaseUnit(item.quantity, item.unit);
      return sum + quantityInBaseUnit;
    }, 0);
    batchTotals.set(batchKey, total);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">
          Last updated: {new Date().toLocaleTimeString()}
        </p>
        <Button
          variant="secondary"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="text-sm"
        >
          {isRefreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>
      {Array.from(stockByBatch.entries()).map(([batchKey, items]) => {
        const batchNo = items[0]?.batch_no;
        const expiryDate = items[0]?.expiry_date;
        const total = batchTotals.get(batchKey) || 0;

        return (
          <div key={batchKey || "no-batch"} className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <div className="flex items-center gap-3">
                <h3 className="font-semibold text-slate-900">
                  {batchNo ? `Batch ${batchNo}` : "No Batch"}
                </h3>
                {expiryDate && (
                  <Badge variant="warning" className="text-xs">
                    Expires {formatDate(expiryDate)}
                  </Badge>
                )}
              </div>
              <div className="text-sm text-slate-600">
                <span className="font-medium">Total: {total.toLocaleString()}</span>{" "}
                <span className="text-slate-500">{baseUnit}</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table className="table-fixed">
                <colgroup>
                  <col className="w-[30%]" />
                  <col className="w-[25%]" />
                  <col className="w-[25%]" />
                  <col className="w-[20%]" />
                </colgroup>
                <THead>
                  <TR>
                    <TH>Location</TH>
                    <TH>Type</TH>
                    <TH className="text-right">Quantity</TH>
                    <TH className="text-right">Unit</TH>
                  </TR>
                </THead>
                <TBody>
                  {items.map((item, idx) => {
                    const itemUnit = item.unit || baseUnit;
                    const quantityInBaseUnit = convertToBaseUnit(item.quantity, item.unit);
                    const showBaseUnit = itemUnit !== baseUnit && quantityInBaseUnit !== item.quantity;

                    return (
                      <TR key={`${item.location_id}-${item.batch_id || "no-batch"}-${idx}`}>
                        <TD className="font-medium text-slate-900">{item.location_label}</TD>
                        <TD>
                          <Badge
                            variant={item.location_type === "mini-warehouse" ? "default" : "info"}
                            className="text-xs capitalize"
                          >
                            {item.location_type}
                          </Badge>
                        </TD>
                        <TD className="text-right font-medium">
                          {showBaseUnit ? (
                            <div className="flex flex-col items-end">
                              <span>{item.quantity.toLocaleString()} {itemUnit}</span>
                              <span className="text-xs text-slate-500 mt-0.5">
                                ({quantityInBaseUnit.toLocaleString()} {baseUnit})
                              </span>
                            </div>
                          ) : (
                            <span>{item.quantity.toLocaleString()} {itemUnit}</span>
                          )}
                        </TD>
                        <TD className="text-right text-sm text-slate-500">
                          {itemUnit}
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </div>
          </div>
        );
      })}
    </div>
  );
};

