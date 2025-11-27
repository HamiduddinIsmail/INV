"use client";

import { useMemo, useState } from "react";
import { differenceInDays, format } from "date-fns";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Boxes, Package, Search, AlertTriangle } from "lucide-react";

interface StockEntry {
  id: string;
  batch_id?: string | null;
  quantity: number;
  product?: {
    id: string;
    sku: string;
    name: string;
    category?: string | null;
    supplier?: { id: string; name: string } | null;
  } | null;
  batch?: { id?: string; batch_no: string; expiry_date?: string | null } | null;
  location?: { id: string; label: string; type?: string | null } | null;
}

interface SupplierSummary {
  id: string;
  name: string;
}

interface ShelfSummary {
  id: string;
  label: string;
}

interface Props {
  stock: StockEntry[];
  suppliers: SupplierSummary[];
  shelves: ShelfSummary[];
}

interface Row {
  id: string;
  stockId: string;
  productId: string | null;
  locationId: string | null;
  batchId: string | null;
  sku: string;
  productName: string;
  supplier: string;
  batchNo: string;
  expiryDate?: string | null;
  quantity: number;
  location: string;
}

const ITEMS_PER_PAGE = 15;

export const DispatchBoard = ({ stock, suppliers, shelves }: Props) => {
  const [search, setSearch] = useState("");
  const [supplierFilter, setSupplierFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [destinations, setDestinations] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [messages, setMessages] = useState<Record<string, { type: "success" | "error"; text: string }>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});

  const supplierMap = useMemo(() => {
    const map = new Map<string, string>();
    suppliers.forEach((supplier) => {
      map.set(supplier.id, supplier.name);
    });
    return map;
  }, [suppliers]);

  const preparedRows = useMemo<Row[]>(() => {
    return stock.map((entry) => ({
      id: entry.id,
      stockId: entry.id,
      productId: entry.product?.id ?? null,
      batchId: entry.batch?.id ?? entry.batch_id ?? null,
      locationId: entry.location?.id ?? null,
      sku: entry.product?.sku ?? "—",
      productName: entry.product?.name ?? "Unknown product",
      supplier: entry.product?.supplier_id ? supplierMap.get(entry.product.supplier_id) ?? "Unassigned" : "Unassigned",
      batchNo: entry.batch?.batch_no ?? "—",
      expiryDate: entry.batch?.expiry_date,
      quantity: entry.quantity,
      location: entry.location?.label ?? "Unknown",
    }));
  }, [stock, supplierMap]);

  const stats = useMemo(() => {
    const totalBatches = preparedRows.length;
    const totalQty = preparedRows.reduce((sum, row) => sum + row.quantity, 0);
    const expiringSoon = preparedRows.filter((row) => {
      if (!row.expiryDate) return false;
      const days = differenceInDays(new Date(row.expiryDate), new Date());
      return days <= 7 && days >= 0;
    }).length;
    const expired = preparedRows.filter((row) => {
      if (!row.expiryDate) return false;
      return differenceInDays(new Date(row.expiryDate), new Date()) < 0;
    }).length;

    return { totalBatches, totalQty, expiringSoon, expired };
  }, [preparedRows]);

  const supplierOptions = useMemo(() => {
    const unique = new Set(preparedRows.map((row) => row.supplier));
    return Array.from(unique);
  }, [preparedRows]);

  const filteredRows = useMemo(() => {
    const query = search.toLowerCase();
    return preparedRows
      .filter((row) => {
        if (query) {
          const haystack = `${row.productName} ${row.sku} ${row.batchNo} ${row.location}`.toLowerCase();
          if (!haystack.includes(query)) {
            return false;
          }
        }
        if (supplierFilter !== "all" && row.supplier !== supplierFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aExpiry = a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity;
        const bExpiry = b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity;
        if (aExpiry !== bExpiry) {
          return aExpiry - bExpiry;
        }
        return a.batchNo.localeCompare(b.batchNo);
      });
  }, [preparedRows, search, supplierFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));

  const paginatedRows = filteredRows.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const getExpiryBadgeVariant = (expiryDate?: string | null) => {
    if (!expiryDate) return "info";
    const days = differenceInDays(new Date(expiryDate), new Date());
    if (days < 0) return "danger";
    if (days <= 7) return "warning";
    return "info";
  };

  const getExpiryText = (expiryDate?: string | null) => {
    if (!expiryDate) return "No expiry";
    const date = new Date(expiryDate);
    const days = differenceInDays(date, new Date());
    const formatted = format(date, "MMM dd, yyyy");
    if (days < 0) return `${formatted} (${Math.abs(days)} days overdue)`;
    if (days === 0) return `${formatted} (expires today)`;
    return `${formatted} (${days} days left)`;
  };

  const handleResetFilters = () => {
    setSearch("");
    setSupplierFilter("all");
    setCurrentPage(1);
  };

  const getRowKey = (row: Row) => row.stockId;

  const handleDispatch = async (row: Row) => {
    const key = getRowKey(row);
    const destination = destinations[key] || shelves[0]?.id;

    if (!row.productId || !row.locationId || !row.batchId || !destination) {
      setMessages((prev) => ({
        ...prev,
        [key]: { type: "error", text: "Missing product, batch, location, or destination." },
      }));
      return;
    }

    const quantity = Math.max(1, Math.min(row.quantity, quantities[key] ?? row.quantity));

    setLoading((prev) => ({ ...prev, [key]: true }));
    setMessages((prev) => ({ ...prev, [key]: undefined }));

    try {
      const response = await fetch("/api/inventory/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: row.productId,
          fromLocationId: row.locationId,
          toLocationId: destination,
          quantity,
          batchId: row.batchId,
        }),
      });

      if (response.ok) {
        setMessages((prev) => ({
          ...prev,
          [key]: { type: "success", text: `Moved ${quantity} pcs to shelf.` },
        }));
      } else {
        const body = await response.json().catch(() => ({}));
        setMessages((prev) => ({
          ...prev,
          [key]: { type: "error", text: body.error ?? "Unable to dispatch batch." },
        }));
      }
    } catch (error) {
      setMessages((prev) => ({
        ...prev,
        [key]: { type: "error", text: "Network error while dispatching." },
      }));
    } finally {
      setLoading((prev) => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Batches ready for dispatch</h2>
              <p className="text-xs text-slate-600">Sorted by earliest expiry. Use filters to focus on critical stock.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  placeholder="Search by SKU, product, batch or location..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>
            <div className="flex flex-wrap gap-2 sm:flex-nowrap">
              <select
                value={supplierFilter}
                onChange={(e) => {
                  setSupplierFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700"
              >
                <option value="all">All suppliers</option>
                {supplierOptions.map((supplier) => (
                  <option key={supplier} value={supplier}>
                    {supplier}
                  </option>
                ))}
              </select>
              <Button variant="ghost" className="text-sm" onClick={handleResetFilters}>
                Reset
              </Button>
            </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <THead>
              <TR>
                <TH>Product</TH>
                <TH>Batch</TH>
                <TH>Supplier</TH>
                <TH>Location</TH>
                <TH>Quantity</TH>
                <TH>Expiry</TH>
                <TH className="text-center">Dispatch</TH>
              </TR>
            </THead>
            <TBody>
              {paginatedRows.length === 0 && (
                <TR>
                  <TD colSpan={7} className="py-10">
                    <Alert className="text-center text-sm text-slate-600">No batches match your filters.</Alert>
                  </TD>
                </TR>
              )}
              {paginatedRows.map((row) => (
                <TR key={row.id} className="border-b border-slate-100">
                  <TD>
                    <div className="flex flex-col">
                      <span className="text-sm font-semibold text-slate-900">{row.productName}</span>
                      <span className="text-xs font-mono text-slate-500">{row.sku}</span>
                    </div>
                  </TD>
                  <TD>
                    <Badge variant="info" className="text-xs">
                      {row.batchNo}
                    </Badge>
                  </TD>
                  <TD className="text-sm text-slate-700">{row.supplier}</TD>
                  <TD className="text-sm text-slate-700">{row.location}</TD>
                  <TD className="text-sm font-semibold text-slate-900">{row.quantity.toLocaleString()}</TD>
                  <TD>
                    <Badge variant={getExpiryBadgeVariant(row.expiryDate)} className="text-xs">
                      {getExpiryText(row.expiryDate)}
                    </Badge>
                  </TD>
                  <TD>
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <select
                          className="flex-1 rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700"
                          value={destinations[row.stockId] ?? shelves[0]?.id ?? ""}
                          onChange={(e) => setDestinations((prev) => ({ ...prev, [row.stockId]: e.target.value }))}
                          disabled={loading[row.stockId]}
                        >
                          {shelves.length === 0 ? (
                            <option value="">No shelves available</option>
                          ) : (
                            shelves.map((shelf) => (
                              <option key={shelf.id} value={shelf.id}>
                                {shelf.label}
                              </option>
                            ))
                          )}
                        </select>
                        <Input
                          type="number"
                          min={1}
                          max={row.quantity}
                          value={quantities[row.stockId] ?? row.quantity}
                          disabled={loading[row.stockId]}
                          onChange={(e) =>
                            setQuantities((prev) => ({
                              ...prev,
                              [row.stockId]: Math.max(1, Math.min(Number(e.target.value), row.quantity)),
                            }))
                          }
                          className="w-24 border-slate-300 px-2 py-1 text-xs"
                        />
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleDispatch(row)}
                        disabled={loading[row.stockId] || shelves.length === 0}
                      >
                        {loading[row.stockId] ? "Dispatching..." : "Dispatch"}
                      </Button>
                      {messages[row.stockId] && (
                        <p
                          className={`text-xs ${
                            messages[row.stockId]?.type === "success" ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {messages[row.stockId]?.text}
                        </p>
                      )}
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>

        {filteredRows.length > ITEMS_PER_PAGE && (
          <div className="flex flex-col gap-3 border-t border-slate-200 px-6 py-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}-
              {Math.min(filteredRows.length, currentPage * ITEMS_PER_PAGE)} of {filteredRows.length} batches
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              >
                Previous
              </Button>
              <span className="text-xs font-semibold text-slate-900">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="ghost"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

