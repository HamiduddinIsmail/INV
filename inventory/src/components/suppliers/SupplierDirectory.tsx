"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Supplier, SupplierStatus } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { SupplierForm } from "./SupplierForm";
import { Eye, Pencil, Inbox, Archive, X, Download, Upload, Search, ChevronLeft, ChevronRight } from "lucide-react";

type SupplierWithMetrics = Supplier & {
  metrics: {
    last_received_at: string | null;
    total_receivings: number;
  };
};

const statusColors: Record<SupplierStatus, string> = {
  active: "bg-emerald-50 text-emerald-700",
  on_hold: "bg-amber-50 text-amber-700",
  archived: "bg-slate-100 text-slate-500",
};

const pageSizes = [10, 25, 50];

export const SupplierDirectory = () => {
  const [suppliers, setSuppliers] = useState<SupplierWithMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SupplierStatus>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizes[0]);
  const [total, setTotal] = useState(0);
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierWithMetrics | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<SupplierWithMetrics | null>(null);
  const [importing, setImporting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handle = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    const fetchSuppliers = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pageSize),
          status: statusFilter,
        });
        if (search) params.set("search", search);

        const response = await fetch(`/api/suppliers?${params.toString()}`);
        if (!response.ok) {
          throw new Error("Failed to load suppliers");
        }
        const body = await response.json();
        setSuppliers(body.data ?? []);
        setTotal(body.total ?? 0);
      } catch (err: any) {
        setError(err.message ?? "Unable to load suppliers");
      } finally {
        setLoading(false);
      }
    };

    fetchSuppliers();
  }, [search, statusFilter, page, pageSize, refreshKey]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const handleArchive = async (supplierId: string) => {
    if (!confirm("Archive this supplier? They will remain available for history.")) return;
    const response = await fetch(`/api/suppliers/${supplierId}`, { method: "DELETE" });
    if (response.ok) {
      setRefreshKey((key) => key + 1);
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const parseCsv = (text: string) => {
    const rows = text
      .split(/\r?\n/)
      .map((row) => row.trim())
      .filter(Boolean);
    if (rows.length < 2) return [];
    const headers = rows[0].split(",").map((h) => h.trim().toLowerCase());
    return rows.slice(1).map((row) => {
      const cells = row.split(",").map((cell) => cell.trim());
      const record: Record<string, string> = {};
      headers.forEach((header, index) => {
        record[header] = cells[index] ?? "";
      });
      return record;
    });
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length === 0) {
        alert("No rows detected. Please ensure the CSV has a header row and at least one entry.");
        return;
      }

      const payload = rows.map((row) => ({
        name: row.name ?? row["supplier name"] ?? "",
        status: (row.status as SupplierStatus) ?? "active",
        category: row.category || null,
        compliance_expiry: row.compliance_expiry || null,
        notes: row.notes || null,
        tags: row.tags ? row.tags.split(";").map((tag) => tag.trim()).filter(Boolean) : [],
        contact: {
          phone: row.phone || undefined,
          email: row.email || undefined,
          address: row.address || undefined,
          pic: row.pic || undefined,
        },
      }));

      const response = await fetch("/api/suppliers/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suppliers: payload }),
      });

      if (!response.ok) {
        throw new Error("Import failed");
      }
      setPage(1);
      setSearch("");
      setSearchInput("");
      setRefreshKey((key) => key + 1);
    } catch (error: any) {
      alert(error.message ?? "Import failed");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExport = async () => {
    const params = new URLSearchParams({
      page: "1",
      limit: "500",
      status: statusFilter,
    });
    if (search) params.set("search", search);
    const response = await fetch(`/api/suppliers?${params.toString()}`);
    if (!response.ok) {
      alert("Unable to export suppliers.");
      return;
    }
    const body = await response.json();
    const rows: SupplierWithMetrics[] = body.data ?? [];
    const header = ["Name", "Phone", "Email", "Address", "PIC", "Status", "Category", "ComplianceExpiry", "Notes", "Tags"];
    const csv = [
      header.join(","),
      ...rows.map((supplier) => {
        const contact = (supplier.contact as Record<string, string> | undefined) ?? {};
        return [
          supplier.name,
          contact.phone ?? "",
          contact.email ?? "",
          contact.address ?? "",
          contact.pic ?? "",
          supplier.status,
          supplier.category ?? "",
          supplier.compliance_expiry ?? "",
          (supplier.notes ?? "").replace(/[\r\n]+/g, " "),
          (supplier.tags ?? []).join(";"),
        ]
          .map((cell) => `"${cell.replace(/"/g, '""')}"`)
          .join(",");
      }),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "suppliers.csv";
    link.click();
  };

  const formatDate = (value?: string | null) => {
    if (!value) return "—";
    return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative w-80 flex-shrink-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 pointer-events-none z-10" />
            <Input
              placeholder="Search by name, phone, email..."
              value={searchInput}
              onChange={(event) => {
                setPage(1);
                setSearchInput(event.target.value);
              }}
              className="pl-10"
            />
          </div>
          <select
            className="h-10 flex-shrink-0 w-48 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as "all" | SupplierStatus);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="secondary" 
            onClick={handleExport}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button 
            variant="outline" 
            onClick={handleImportClick} 
            isLoading={importing}
            className="flex items-center gap-2"
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 bg-gradient-to-r from-slate-50 to-white px-4 py-3">
        <div className="text-sm font-medium text-slate-700">
          Showing <span className="font-bold text-slate-900">{(page - 1) * pageSize + 1}</span> -{" "}
          <span className="font-bold text-slate-900">{Math.min(page * pageSize, total)}</span> of{" "}
          <span className="font-bold text-slate-900">{total}</span> suppliers
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">Rows per page:</span>
          <select
            className="h-9 rounded-lg border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-700 shadow-sm transition-all hover:border-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <Table>
          <THead className="bg-gradient-to-r from-slate-50 to-slate-100/50">
            <TR>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Name</TH>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Contact</TH>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Status</TH>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Category</TH>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Compliance</TH>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Last receiving</TH>
              <TH className="px-6 py-4 text-left text-xs font-bold uppercase tracking-wider text-slate-700">Receivings</TH>
              <TH className="px-6 py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-700">Actions</TH>
            </TR>
          </THead>
          <TBody className="divide-y divide-slate-100">
            {loading ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center text-sm text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600"></div>
                    <span>Loading suppliers...</span>
                  </div>
                </TD>
              </TR>
            ) : error ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center text-sm text-rose-600">
                  <div className="flex flex-col items-center gap-2">
                    <span className="font-semibold">Error loading suppliers</span>
                    <span className="text-xs text-slate-500">{error}</span>
                  </div>
                </TD>
              </TR>
            ) : suppliers.length === 0 ? (
              <TR>
                <TD colSpan={8} className="py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="rounded-full bg-slate-100 p-3">
                      <Search className="h-6 w-6 text-slate-400" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">No suppliers found</p>
                    <p className="text-xs text-slate-500">
                      {search ? "Try adjusting your search terms" : "Get started by adding your first supplier"}
                    </p>
                  </div>
                </TD>
              </TR>
            ) : (
              suppliers.map((supplier) => {
                const contact = (supplier.contact as Record<string, string> | undefined) ?? {};
                return (
                  <TR
                    key={supplier.id}
                    className="group transition-all hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-slate-50/50 border-b border-slate-100 last:border-0"
                  >
                    <TD className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="font-semibold text-slate-900">{supplier.name}</div>
                        {supplier.notes && (
                          <p className="text-xs text-slate-500 line-clamp-1 max-w-xs">{supplier.notes}</p>
                        )}
                      </div>
                    </TD>
                    <TD className="px-6 py-4">
                      <div className="flex flex-col gap-1 text-sm text-slate-600">
                        {contact.phone && (
                          <a href={`tel:${contact.phone}`} className="hover:text-blue-600 transition-colors">
                            {contact.phone}
                          </a>
                        )}
                        {contact.email && (
                          <a href={`mailto:${contact.email}`} className="hover:text-blue-600 transition-colors">
                            {contact.email}
                          </a>
                        )}
                        {!contact.phone && !contact.email && <span className="text-slate-400">—</span>}
                      </div>
                    </TD>
                    <TD className="px-6 py-4">
                      <Badge className={`${statusColors[supplier.status]} font-medium`}>
                        {supplier.status.replace("_", " ")}
                      </Badge>
                    </TD>
                    <TD className="px-6 py-4 text-sm text-slate-600">
                      {supplier.category || <span className="text-slate-400">—</span>}
                    </TD>
                    <TD className="px-6 py-4 text-sm text-slate-600">
                      {formatDate(supplier.compliance_expiry)}
                    </TD>
                    <TD className="px-6 py-4 text-sm text-slate-600">
                      {formatDate(supplier.metrics.last_received_at)}
                    </TD>
                    <TD className="px-6 py-4">
                      <span className="inline-flex items-center justify-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        {supplier.metrics.total_receivings}
                      </span>
                    </TD>
                    <TD className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          variant="ghost"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedSupplier(supplier);
                          }}
                          className="h-8 w-8 rounded-lg border border-slate-300 bg-white p-0 text-slate-600 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md"
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={(event) => {
                            event.stopPropagation();
                            setEditingSupplier(supplier);
                          }}
                          className="h-8 w-8 rounded-lg border border-slate-300 bg-white p-0 text-slate-600 shadow-sm transition-all hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 hover:shadow-md"
                          title="Edit supplier"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Link 
                          href={`/receiving?supplierId=${supplier.id}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button 
                            variant="ghost"
                            className="h-8 w-8 rounded-lg border border-slate-300 bg-white p-0 text-slate-600 shadow-sm transition-all hover:border-purple-400 hover:bg-purple-50 hover:text-purple-700 hover:shadow-md"
                            title="Receive goods"
                          >
                            <Inbox className="h-4 w-4" />
                          </Button>
                        </Link>
                        {supplier.status !== "archived" && (
                          <Button
                            variant="ghost"
                            onClick={(event) => {
                              event.stopPropagation();
                              handleArchive(supplier.id);
                            }}
                            className="h-8 w-8 rounded-lg border border-slate-300 bg-white p-0 text-rose-600 shadow-sm transition-all hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 hover:shadow-md"
                            title="Archive supplier"
                          >
                            <Archive className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })
            )}
          </TBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm">
            <span className="text-slate-600">Page</span>
            <span className="font-bold text-slate-900">{page}</span>
            <span className="text-slate-600">of</span>
            <span className="font-bold text-slate-900">{totalPages}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
              disabled={page === 1}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-300 disabled:hover:bg-white"
            >
              <ChevronLeft className="mr-1.5 h-4 w-4" />
              Previous
            </Button>
            <Button
              variant="ghost"
              onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={page === totalPages}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-300 disabled:hover:bg-white"
            >
              Next
              <ChevronRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {selectedSupplier && (
        <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900 mb-1">{selectedSupplier.name}</h3>
              {selectedSupplier.category && (
                <p className="text-sm font-medium text-slate-600">{selectedSupplier.category}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${statusColors[selectedSupplier.status]} font-semibold`}>
                {selectedSupplier.status.replace("_", " ")}
              </Badge>
              <Button
                variant="ghost"
                onClick={() => setSelectedSupplier(null)}
                className="h-8 w-8 rounded-lg border border-slate-300 bg-white p-0 text-slate-600 shadow-sm transition-all hover:border-slate-400 hover:bg-slate-50"
                title="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Contact Information</p>
              <div className="space-y-2.5 text-sm">
                {selectedSupplier.contact?.pic && (
                  <div className="flex items-start gap-2">
                    <span className="font-medium text-slate-700 min-w-[60px]">PIC:</span>
                    <span className="text-slate-600">{selectedSupplier.contact.pic}</span>
                  </div>
                )}
                {selectedSupplier.contact?.phone && (
                  <div className="flex items-start gap-2">
                    <span className="font-medium text-slate-700 min-w-[60px]">Phone:</span>
                    <a 
                      className="text-blue-600 hover:text-blue-700 hover:underline transition-colors" 
                      href={`tel:${selectedSupplier.contact.phone}`}
                    >
                      {selectedSupplier.contact.phone}
                    </a>
                  </div>
                )}
                {selectedSupplier.contact?.email && (
                  <div className="flex items-start gap-2">
                    <span className="font-medium text-slate-700 min-w-[60px]">Email:</span>
                    <a 
                      className="text-blue-600 hover:text-blue-700 hover:underline transition-colors" 
                      href={`mailto:${selectedSupplier.contact.email}`}
                    >
                      {selectedSupplier.contact.email}
                    </a>
                  </div>
                )}
                {selectedSupplier.contact?.address && (
                  <div className="flex items-start gap-2">
                    <span className="font-medium text-slate-700 min-w-[60px]">Address:</span>
                    <span className="text-slate-600">{selectedSupplier.contact.address}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Activity & Compliance</p>
              <div className="space-y-2.5 text-sm">
                <div className="flex items-start gap-2">
                  <span className="font-medium text-slate-700 min-w-[100px]">Compliance:</span>
                  <span className="text-slate-600">{formatDate(selectedSupplier.compliance_expiry)}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-slate-700 min-w-[100px]">Last receiving:</span>
                  <span className="text-slate-600">{formatDate(selectedSupplier.metrics.last_received_at)}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-medium text-slate-700 min-w-[100px]">Total receivings:</span>
                  <span className="inline-flex items-center justify-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {selectedSupplier.metrics.total_receivings}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {selectedSupplier.tags && selectedSupplier.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {selectedSupplier.tags.map((tag) => (
                <Badge key={tag} variant="info" className="font-medium bg-slate-100 text-slate-700">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {selectedSupplier.notes && (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Notes</p>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedSupplier.notes}</p>
            </div>
          )}
        </div>
      )}

      {editingSupplier &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setEditingSupplier(null);
              }
            }}
          >
            <div className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl border border-white/70 bg-white/95 shadow-[0_20px_70px_rgba(15,23,42,0.35)] animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-white/90 backdrop-blur">
                <h3 className="text-lg font-bold text-slate-900">Edit Supplier</h3>
                <Button
                  variant="ghost"
                  onClick={() => setEditingSupplier(null)}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50 hover:border-slate-400 transition-all"
                  title="Close form"
                >
                  <X className="mr-1.5 h-4 w-4" />
                  Close
                </Button>
              </div>
              <div className="overflow-y-auto max-h-[calc(90vh-80px)] p-6">
                <SupplierForm
                  supplier={editingSupplier}
                  onComplete={() => {
                    setEditingSupplier(null);
                    setRefreshKey((key) => key + 1);
                  }}
                />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

