"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Product } from "@/types/database";
import { Pencil, Trash2, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Search, Package, MapPin } from "lucide-react";

interface ProductWithStock extends Product {
  stock_total?: number;
  stock_unit?: string;
  conversion_count?: number;
  conversions?: Array<{ from_unit: string; to_unit: string; conversion_rate: number }>;
  stock_by_location?: Array<{ location: string; quantity: number; unit: string }>;
}

interface Props {
  products: ProductWithStock[];
}

const ITEMS_PER_PAGE_OPTIONS = [10, 20, 50, 100];

export const ProductsList = ({ products }: Props) => {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"sku" | "name" | "stock">("sku");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE_OPTIONS[1]); // Default to 20

  const handleDelete = async (productId: string) => {
    if (!confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      return;
    }

    setDeleting(productId);
    try {
      const response = await fetch(`/api/products?id=${productId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        router.refresh();
      } else {
        const body = await response.json().catch(() => ({}));
        alert(body.error ?? "Unable to delete product");
      }
    } catch (error) {
      alert("Unable to delete product");
    } finally {
      setDeleting(null);
    }
  };

  const filteredAndSorted = useMemo(() => {
    let filtered = products;

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.sku.toLowerCase().includes(query) ||
          p.name.toLowerCase().includes(query) ||
          (p.description?.toLowerCase().includes(query) ?? false) ||
          (p.barcode?.toLowerCase().includes(query) ?? false),
      );
    }

    // Apply sorting
    filtered = [...filtered].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      switch (sortBy) {
        case "sku":
          aVal = a.sku;
          bVal = b.sku;
          break;
        case "name":
          aVal = a.name;
          bVal = b.name;
          break;
        case "stock":
          aVal = a.stock_total ?? 0;
          bVal = b.stock_total ?? 0;
          break;
        default:
          return 0;
      }

      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortOrder === "asc"
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }
      return sortOrder === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });

    return filtered;
  }, [products, searchQuery, sortBy, sortOrder]);

  // Calculate pagination
  const totalItems = filteredAndSorted.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = filteredAndSorted.slice(startIndex, endIndex);

  // Reset to page 1 when search or filters change
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleItemsPerPageChange = (value: number) => {
    setItemsPerPage(value);
    setCurrentPage(1);
  };

  // Generate page numbers to display
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      // Show all pages if total is less than max visible
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (currentPage <= 3) {
        // Near the start
        for (let i = 2; i <= 4; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        // Near the end
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // In the middle
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="text"
            placeholder="Search by SKU, name, or description..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-10 h-11 border-slate-300 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2">
            <Package className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-700">
              {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs font-medium text-slate-700">Per page:</label>
            <select
              value={itemsPerPage}
              onChange={(e) => handleItemsPerPageChange(Number(e.target.value))}
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-all focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 hover:border-slate-400"
            >
              {ITEMS_PER_PAGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredAndSorted.length > 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <Table className="border-0 w-full min-w-full">
              <colgroup>
                <col style={{ width: "12%" }} />
                <col style={{ width: "25%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "28%" }} />
                <col style={{ width: "10%" }} />
                <col style={{ width: "10%" }} />
              </colgroup>
              <THead>
                <TR className="bg-gradient-to-r from-slate-50 to-slate-100/50 border-b border-slate-200">
                <TH className="px-4 py-4 lg:px-6 xl:px-8">
                  <button
                    onClick={() => handleSort("sku")}
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 hover:text-slate-900 transition-colors"
                  >
                    SKU
                    {sortBy === "sku" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="h-3 w-3 text-blue-600" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-blue-600" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    )}
                  </button>
                </TH>
                <TH className="px-4 py-4 lg:px-6 xl:px-8">
                  <button
                    onClick={() => handleSort("name")}
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 hover:text-slate-900 transition-colors"
                  >
                    Name
                    {sortBy === "name" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="h-3 w-3 text-blue-600" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-blue-600" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    )}
                  </button>
                </TH>
                <TH className="px-4 py-4 lg:px-6 xl:px-8 text-xs font-bold uppercase tracking-wider text-slate-700">Conversions</TH>
                <TH className="px-4 py-4 lg:px-6 xl:px-8 text-xs font-bold uppercase tracking-wider text-slate-700">Distribution</TH>
                <TH className="px-4 py-4 lg:px-6 xl:px-8">
                  <button
                    onClick={() => handleSort("stock")}
                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 hover:text-slate-900 transition-colors"
                  >
                    Total Qty
                    {sortBy === "stock" ? (
                      sortOrder === "asc" ? (
                        <ArrowUp className="h-3 w-3 text-blue-600" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-blue-600" />
                      )
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    )}
                  </button>
                </TH>
                <TH className="px-4 py-4 lg:px-6 xl:px-8 text-xs font-bold uppercase tracking-wider text-slate-700 text-center">Actions</TH>
              </TR>
            </THead>
            <TBody className="divide-y divide-slate-100">
              {paginatedProducts.map((product, idx) => (
                <TR 
                  key={product.id} 
                  className="group transition-all hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-slate-50/50 border-b border-slate-100 last:border-0"
                >
                  <TD className="px-4 py-4 lg:px-6 xl:px-8">
                    <div className="flex flex-col items-center gap-2.5">
                      {product.image_url ? (
                        <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 shadow-sm group-hover:border-blue-200 group-hover:shadow-md transition-all">
                          <img
                            src={product.image_url}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-gradient-to-br from-slate-50 to-slate-100 text-slate-400 group-hover:border-blue-200 group-hover:bg-blue-50/50 transition-all">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <span className="font-mono text-xs font-semibold text-slate-900 text-center">{product.sku}</span>
                    </div>
                  </TD>
                  <TD className="px-4 py-4 lg:px-6 xl:px-8">
                    <div className="flex flex-col gap-1.5">
                      <Link
                        href={`/products/${product.id}`}
                        className="text-xs font-semibold text-slate-900 hover:text-blue-600 hover:underline transition-colors line-clamp-2"
                        title={product.name}
                      >
                        {product.name}
                      </Link>
                      {product.barcode ? (
                        <span className="inline-block rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-medium text-slate-600 truncate max-w-full" title={product.barcode}>
                          {product.barcode}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 italic">No barcode</span>
                      )}
                    </div>
                  </TD>
                  <TD className="px-4 py-4 lg:px-6 xl:px-8">
                    {product.conversions && product.conversions.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {product.conversions.map((conv, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center rounded-md bg-blue-50 border border-blue-200 px-2 py-1 text-xs font-medium text-blue-700"
                            title={`${conv.conversion_rate} ${conv.from_unit} = 1 ${conv.to_unit}`}
                          >
                            <span className="font-semibold">{conv.from_unit}</span>
                            <span className="mx-1 text-blue-500">→</span>
                            <span className="font-semibold">{conv.to_unit}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </TD>
                  <TD className="px-4 py-4 lg:px-6 xl:px-8">
                    {product.stock_by_location && product.stock_by_location.length > 0 ? (
                      <div className="space-y-1.5">
                        {product.stock_by_location.map((stock, idx) => (
                          <div key={idx} className="flex items-start gap-2 rounded-md bg-slate-50 px-2.5 py-1.5 border border-slate-200">
                            <MapPin className="h-3.5 w-3.5 flex-shrink-0 text-slate-500 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-semibold text-slate-700 truncate leading-tight">{stock.location}</div>
                              <div className="text-xs font-bold text-slate-900 leading-tight">
                                {stock.quantity.toLocaleString()}{stock.unit}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 border border-amber-200">
                        <Package className="h-3.5 w-3.5" />
                        No stock
                      </span>
                    )}
                  </TD>
                  <TD className="px-4 py-4 lg:px-6 xl:px-8">
                    {product.stock_total !== undefined ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-bold text-slate-900">
                          {product.stock_total.toLocaleString()}
                        </span>
                        <span className="text-xs font-medium text-slate-600">{product.stock_unit || "pcs"}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </TD>
                  <TD className="px-4 py-4 lg:px-6 xl:px-8">
                    <div className="flex items-center justify-center gap-2">
                      <Link href={`/products/${product.id}`}>
                        <Button
                          variant="ghost"
                          className="h-8 w-8 rounded-lg border-2 border-blue-400 bg-blue-50 p-0 text-blue-700 shadow-sm transition-all hover:border-blue-500 hover:bg-blue-100 hover:text-blue-800 hover:shadow-md"
                          title="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        className="h-8 w-8 rounded-lg border-2 border-rose-400 bg-rose-50 p-0 text-rose-700 shadow-sm transition-all hover:border-rose-500 hover:bg-rose-100 hover:text-rose-800 hover:shadow-md disabled:opacity-50"
                        onClick={() => handleDelete(product.id)}
                        disabled={deleting === product.id}
                        title="Delete product"
                      >
                        {deleting === product.id ? (
                          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-rose-300 border-t-rose-600" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-gradient-to-br from-slate-50 to-white p-12">
          <div className="rounded-full bg-slate-100 p-4 mb-4">
            <Package className="h-8 w-8 text-slate-400" />
          </div>
          <p className="text-xs font-semibold text-slate-900 mb-1">
            {searchQuery ? "No products found" : "No products yet"}
          </p>
          <p className="text-xs text-slate-500 text-center max-w-sm">
            {searchQuery 
              ? "Try adjusting your search terms to find what you're looking for."
              : "Get started by adding your first product to the catalog."}
          </p>
        </div>
      )}

      {/* Pagination */}
      {filteredAndSorted.length > 0 && totalPages > 1 && (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-slate-200 bg-white px-6 py-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-600">Page</span>
            <span className="font-bold text-slate-900">{currentPage}</span>
            <span className="text-slate-600">of</span>
            <span className="font-bold text-slate-900">{totalPages}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-300 disabled:hover:bg-white"
            >
              <ChevronLeft className="mr-1.5 h-4 w-4" />
              Previous
            </Button>

            <div className="flex items-center gap-1">
              {getPageNumbers().map((page, index) => {
                if (page === "...") {
                  return (
                    <span key={`ellipsis-${index}`} className="px-2 text-xs font-medium text-slate-400">
                      ...
                    </span>
                  );
                }

                const pageNum = page as number;
                const isActive = pageNum === currentPage;

                return (
                  <Button
                    key={pageNum}
                    variant="ghost"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`h-10 min-w-[40px] rounded-lg border px-3 text-xs font-bold transition-all ${
                      isActive
                        ? "border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700 shadow-md hover:from-blue-100 hover:to-blue-150"
                        : "border-slate-300 bg-white text-slate-700 shadow-sm hover:border-blue-300 hover:bg-slate-50 hover:shadow-md"
                    }`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
            </div>

            <Button
              variant="ghost"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition-all hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 hover:shadow-md disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-300 disabled:hover:bg-white"
            >
              Next
              <ChevronRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

