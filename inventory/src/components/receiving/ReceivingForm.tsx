"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QRCodeScanner } from "@/components/scanner/QRCodeScanner";
import { Alert } from "@/components/ui/alert";
import { ProductUnitConversion } from "@/types/database";

const schema = z.object({
  supplierId: z.string().uuid(),
  productId: z.string().uuid(),
  batchNo: z.string().min(1).optional(), // Auto-generated, but can be overridden
  quantity: z.coerce.number().int().positive(),
  unit: z.string().min(1),
  hasExpiry: z.boolean().optional(),
  expiryDate: z.string().optional(),
  manufacturedDate: z.string().optional(),
  locationId: z.string().uuid(),
  receivingDate: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Option {
  id: string;
  label: string;
}

interface Props {
  suppliers: Option[];
  products: Array<Option & { sku?: string; unit?: string; barcode?: string }>;
  locations: Option[];
  defaultSupplierId?: string;
}

export const ReceivingForm = ({ suppliers, products, locations, defaultSupplierId }: Props) => {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [availableUnits, setAvailableUnits] = useState<Array<{ value: string; label: string }>>([]);
  const [selectedProduct, setSelectedProduct] = useState<{ id: string; unit: string } | null>(null);
  const [conversionPrompt, setConversionPrompt] = useState<{
    productId: string;
    productName: string;
    unit: string;
  } | null>(null);
  const [manualBarcode, setManualBarcode] = useState("");
  const [isManualMatching, setIsManualMatching] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      supplierId: defaultSupplierId ?? "",
      quantity: 1,
      unit: "",
      hasExpiry: false,
    },
  });

  const productId = form.watch("productId");
  const supplierId = form.watch("supplierId");
  const batchNoValue = form.watch("batchNo");
  const hasExpiry = form.watch("hasExpiry");

  useEffect(() => {
    if (defaultSupplierId) {
      form.setValue("supplierId", defaultSupplierId);
    }
  }, [defaultSupplierId, form]);

  // Fetch unit conversions and next batch number when product changes
  useEffect(() => {
    if (!productId) {
      setAvailableUnits([]);
      setSelectedProduct(null);
      form.setValue("unit", "");
      form.setValue("batchNo", "");
      return;
    }

    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const baseUnit = product.unit || "pcs";
    setSelectedProduct({ id: productId, unit: baseUnit });

    // Fetch next batch number for this product
    fetch(`/api/inventory/next-batch?productId=${productId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.batchNo) {
          form.setValue("batchNo", data.batchNo);
        }
      })
      .catch(() => {
        // If error, set default to 001
        form.setValue("batchNo", "001");
      });

    // Fetch conversions for this product
    fetch(`/api/products/${productId}/conversions`)
      .then((res) => res.json())
      .then((data) => {
        const units: Set<string> = new Set([baseUnit]);
        const unitLabels: Record<string, string> = { [baseUnit]: `Base: ${baseUnit}` };

        // Collect all unique units from conversions
        if (data.conversions) {
          data.conversions.forEach((conv: ProductUnitConversion) => {
            units.add(conv.from_unit);
            units.add(conv.to_unit);
            
            // Build labels showing conversions
            if (!unitLabels[conv.from_unit]) {
              unitLabels[conv.from_unit] = conv.from_unit;
            }
            if (!unitLabels[conv.to_unit]) {
              unitLabels[conv.to_unit] = conv.to_unit;
            }
          });
        }

        const unitsArray = Array.from(units).map((unit) => ({
          value: unit,
          label: unitLabels[unit] || unit,
        }));

        setAvailableUnits(unitsArray);
        // Set default to base unit (reset when product changes)
        form.setValue("unit", baseUnit);
      })
      .catch(() => {
        // If no conversions, just use base unit
        setAvailableUnits([{ value: baseUnit, label: `Base: ${baseUnit}` }]);
        form.setValue("unit", baseUnit);
      });

    // Fetch supplier for this product (from most recent batch)
    fetchSupplierForProduct(productId);
  }, [productId, products, form, defaultSupplierId]);

  useEffect(() => {
    if (!hasExpiry) {
      form.setValue("expiryDate", "");
    }
  }, [hasExpiry, form]);

  const normalizeDateInput = (value?: string) => {
    if (!value) return undefined;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return undefined;
    return date.toISOString();
  };

  const sanitizeDateField = (value?: string) => {
    if (!value) return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  };

  const fetchSupplierForProduct = (productId: string) => {
    return fetch(`/api/products/${productId}/supplier`)
      .then((res) => res.json())
      .then((data) => {
        if (data.supplierId) {
          const currentSupplierId = form.getValues("supplierId");
          if (!currentSupplierId || (!defaultSupplierId && !currentSupplierId)) {
            form.setValue("supplierId", data.supplierId);
          }
        }
      })
      .catch(() => {});
  };

  const setProductFromLookup = (productId: string) => {
    form.setValue("productId", productId);
    fetchSupplierForProduct(productId);
  };

  const tryMatchBarcode = (rawValue: string, context: "manual" | "scanner") => {
    const trimmedValue = rawValue.trim();
    if (!trimmedValue) {
      setStatus("error");
      setMessage("Barcode value is empty.");
      return false;
    }

    const productByBarcode = products.find(
      (p) => p.barcode && p.barcode.toLowerCase() === trimmedValue.toLowerCase(),
    );

    if (productByBarcode) {
      setProductFromLookup(productByBarcode.id);
      setStatus("idle");
      setMessage(
        `${context === "scanner" ? "Scan" : "Manual entry"} matched: ${
          productByBarcode.sku ?? productByBarcode.label
        }`,
      );
      return true;
    }

    setStatus("error");
    setMessage(
      context === "manual"
        ? "No product found for that barcode. Register the product first in Products."
        : "No product found for this barcode. Ensure the product has a barcode set.",
    );
    return false;
  };

  const handleManualBarcodeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setIsManualMatching(true);
    const matched = tryMatchBarcode(manualBarcode, "manual");
    if (matched) {
      setManualBarcode("");
    }
    setIsManualMatching(false);
  };

  const onSubmit = async (values: FormValues) => {
    setStatus("idle");
    setMessage(null);

    if (values.hasExpiry && (!values.expiryDate || values.expiryDate.trim().length === 0)) {
      setStatus("error");
      setMessage("Please set an expiry date for this batch.");
      return;
    }

    // Ensure batch number is set (auto-generate if missing)
    let batchNo = values.batchNo;
    if (!batchNo || batchNo.trim() === "") {
      try {
        const nextBatchResponse = await fetch(
          `/api/inventory/next-batch?productId=${values.productId}`,
        );
        if (nextBatchResponse.ok) {
          const { batchNo: nextBatch } = await nextBatchResponse.json();
          if (nextBatch) {
            batchNo = nextBatch;
            form.setValue("batchNo", nextBatch);
          }
        }
      } catch {
        // If error, use default (A00001 format)
        batchNo = "A00001";
        form.setValue("batchNo", "A00001");
      }
    }

    // Check for duplicate batch
    const product = products.find((p) => p.id === values.productId);
    if (product && batchNo) {
      const checkResponse = await fetch(
        `/api/inventory/check-batch?productId=${values.productId}&batchNo=${encodeURIComponent(batchNo)}`,
      );
      if (checkResponse.ok) {
        const { exists } = await checkResponse.json();
        if (exists) {
          if (
            !confirm(
              `Batch "${batchNo}" already exists for this product. Do you want to continue?`,
            )
          ) {
            return;
          }
        }
      }
    }

    const payload = {
      ...values,
      batchNo: batchNo || values.batchNo, // Use the ensured batch number
      receivingDate: normalizeDateInput(values.receivingDate),
      expiryDate: values.hasExpiry ? sanitizeDateField(values.expiryDate) : undefined,
      manufacturedDate: sanitizeDateField(values.manufacturedDate),
    };
    delete (payload as any).hasExpiry;

    const response = await fetch("/api/inventory/receive", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      setStatus("success");
      setMessage("Goods received successfully. Stock updated.");
      setShowSuccessModal(true);
      const product = products.find((p) => p.id === values.productId);
      const baseUnit = product?.unit || "pcs";
      form.reset({
        supplierId: values.supplierId,
        quantity: 1,
        unit: baseUnit,
        batchNo: "",
        hasExpiry: false,
        expiryDate: "",
        manufacturedDate: "",
        receivingDate: new Date().toISOString().slice(0, 16),
      });
      // Refresh the page to update stock display
      setTimeout(() => {
        router.refresh();
      }, 1000);
    } else {
      const body = await response.json().catch(() => ({}));
      if (
        response.status === 400 &&
        typeof body.error === "string" &&
        body.error.toLowerCase().includes("conversion")
      ) {
        setConversionPrompt({
          productId: values.productId,
          productName: product?.label ?? "",
          unit: values.unit,
        });
        setStatus("error");
        setMessage(null);
        return;
      }
      setStatus("error");
      setMessage(body.error ?? "Unable to receive goods.");
    }
  };

  const steps = [
    {
      title: "Scan or enter barcode",
      detail: "Use the camera or type the barcode. We'll autofill product + supplier.",
    },
    {
      title: "Check batch + quantity",
      detail: "Verify batch number, units, expiry and manufacturing details.",
    },
    {
      title: "Select storage & record",
      detail: "Choose the receiving location, then save to update stock instantly.",
    },
  ];

  const selectedProductInfo = products.find((p) => p.id === productId);
  const selectedSupplier = suppliers.find((s) => s.id === supplierId);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.1fr_1.1fr]">
        <section className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step 1</p>
            <h2 className="text-lg font-semibold text-slate-900">Scan or enter barcode</h2>
            <p className="text-sm text-slate-500">
              Start every receiving by scanning a QR/barcode or typing the product barcode manually.
            </p>
          </div>
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-800">Manual barcode entry</p>
              <p className="mt-1 text-xs text-slate-500">Type the product barcode if you cannot scan it.</p>
              <form className="mt-3 flex flex-col gap-3" onSubmit={handleManualBarcodeSubmit}>
                <Input
                  value={manualBarcode}
                  onChange={(event) => setManualBarcode(event.target.value)}
                  placeholder="e.g. 9551234567890"
                  aria-label="Manual barcode"
                />
                <Button
                  type="submit"
                  disabled={!manualBarcode.trim()}
                  isLoading={isManualMatching}
                  className="w-full"
                >
                  Match barcode
                </Button>
              </form>
              <p className="mt-2 text-xs text-slate-400">
                Need to register a product?{" "}
                <Link href="/products" className="text-blue-600 hover:underline">
                  Open products
                </Link>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">Scan QR / barcode</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Camera or handheld scanner can fill the form automatically.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="text-xs font-semibold text-slate-700 border-slate-300 hover:border-slate-400 hover:bg-slate-50"
                  onClick={() => setShowScanner((prev) => !prev)}
                >
                  {showScanner ? "Hide scanner" : "Open scanner"}
                </Button>
              </div>
              {showScanner ? (
                <>
                  <QRCodeScanner
                    onResult={(value) => {
                      const trimmedValue = value.trim();

                      if (!trimmedValue) {
                        setStatus("error");
                        setMessage("Scanned value is empty.");
                        return;
                      }

                      try {
                        const parts = trimmedValue.split(":");
                        if (parts.length >= 4) {
                          const [, sku, batchNo, locationCode] = parts;

                          const product = products.find((p) => p.sku === sku);
                          if (product) {
                            setProductFromLookup(product.id);
                          }

                          const location = locations.find((l) =>
                            l.label.toLowerCase().includes(locationCode.toLowerCase()),
                          );
                          if (location) {
                            form.setValue("locationId", location.id);
                          }

                          if (batchNo) {
                            form.setValue("batchNo", batchNo);
                          }

                          setStatus("idle");
                          setMessage(`QR scanned: ${sku} - ${batchNo}`);
                          return;
                        }

                        tryMatchBarcode(trimmedValue, "scanner");
                      } catch (error) {
                        setStatus("error");
                        setMessage("Error parsing scan result.");
                      }
                    }}
                  />
                  <Alert variant="default">
                    Scan a QR (<code>tenant:SKU:BATCH:LOCATION</code>) or a product barcode to auto-fill the form.
                  </Alert>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Click “Open scanner” to launch the camera widget. Handheld scanners can still input directly into the
                  active field.
                </p>
              )}
            </div>
          </div>
        </section>

        <form
          className="space-y-6 xl:col-span-2 grid gap-6 xl:grid-cols-2"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <section className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step 2</p>
            <h2 className="text-lg font-semibold text-slate-900">Check batch & product details</h2>
            <p className="text-sm text-slate-500">
              Supplier and product are auto-filled from the barcode. Adjust batch number if needed.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-slate-500">Supplier</span>
              <select
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2"
                {...form.register("supplierId")}
              >
                <option value="">Select supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm">
              <span className="text-slate-500">Product</span>
              <select
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2"
                {...form.register("productId")}
              >
                <option value="">Select product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.sku ? `${product.sku} · ${product.label}` : product.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-[1.2fr_0.8fr]">
            <label className="text-sm">
              <span className="text-slate-500">Batch No.</span>
              <Input
                className="mt-1"
                {...form.register("batchNo")}
                placeholder="A00001"
                title="Batch number is automatically generated (can be overridden)"
              />
              <p className="mt-1 text-xs text-slate-400">
                Auto-generated: A00001 → A99999 → B00001 (editable if needed)
              </p>
            </label>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
              {selectedProductInfo ? (
                <>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Product summary</p>
                  <p className="mt-1 text-base font-semibold text-slate-900">{selectedProductInfo.label}</p>
                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    {selectedProductInfo.sku && (
                      <p>
                        SKU: <span className="font-semibold text-slate-800">{selectedProductInfo.sku}</span>
                      </p>
                    )}
                    <p>
                      Default unit:{" "}
                      <span className="font-semibold text-slate-800">{selectedProductInfo.unit ?? "pcs"}</span>
                    </p>
                    <p>
                      Supplier:{" "}
                      <span className="font-semibold text-slate-800">
                        {selectedSupplier?.label ?? "Auto-detected after scan"}
                      </span>
                    </p>
                    <p>
                      Batch #:{" "}
                      <span className="font-semibold text-slate-800">{batchNoValue || "Pending auto"}</span>
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-xs text-slate-500">
                  Scan or select a product to see its default unit, supplier, and batch information here.
                </div>
              )}
            </div>
          </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-sm space-y-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Step 3</p>
            <h2 className="text-lg font-semibold text-slate-900">Select quantity, dates & storage location</h2>
            <p className="text-sm text-slate-500">
              Confirm dates, enter quantity + unit, choose the storage location, then record the receiving.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-slate-500">Quantity</span>
              <Input
                className="mt-1"
                type="number"
                {...form.register("quantity")}
                placeholder="0"
                min={1}
              />
            </label>
            <label className="text-sm">
              <span className="text-slate-500">Unit</span>
              <select
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2"
                {...form.register("unit")}
                disabled={!productId || availableUnits.length === 0}
              >
                <option value="">Select unit</option>
                {availableUnits.map((unit) => (
                  <option key={unit.value} value={unit.value}>
                    {unit.label}
                  </option>
                ))}
              </select>
              {!productId && (
                <p className="mt-1 text-xs text-slate-400">Select a product first</p>
              )}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-slate-500">Receiving date</span>
              <Input
                className="mt-1"
                type="datetime-local"
                {...form.register("receivingDate")}
                defaultValue={new Date().toISOString().slice(0, 16)}
              />
            </label>
            <label className="text-sm">
              <span className="flex items-center justify-between text-slate-500">
                <span>Expiry date</span>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300"
                    {...form.register("hasExpiry")}
                  />
                  Requires expiry
                </label>
              </span>
              <Input
                className="mt-1"
                type="date"
                {...form.register("expiryDate")}
                disabled={!hasExpiry}
                required={hasExpiry}
              />
              {!hasExpiry && (
                <p className="mt-1 text-xs text-slate-400">Enable “Requires expiry” to capture a date.</p>
              )}
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm">
              <span className="text-slate-500">Manufactured date</span>
              <Input className="mt-1" type="date" {...form.register("manufacturedDate")} />
            </label>
            <label className="text-sm">
              <span className="text-slate-500">Storage location</span>
              <select
                className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2"
                {...form.register("locationId")}
              >
                <option value="">Select location</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" isLoading={form.formState.isSubmitting}>
              Record receiving
            </Button>
            {status === "error" && <span className="text-sm text-rose-600">{message}</span>}
          </div>
          </section>
        </form>
      </div>
      {conversionPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Unit conversion required</h3>
            <p className="mt-2 text-sm text-slate-600">
              {conversionPrompt.productName ? (
                <>
                  <span className="font-medium">{conversionPrompt.productName}</span> does not have a conversion
                  configured for <span className="font-semibold">{conversionPrompt.unit}</span>. Please add this
                  conversion before receiving in that unit.
                </>
              ) : (
                <>
                  This product does not have a conversion configured for{" "}
                  <span className="font-semibold">{conversionPrompt.unit}</span>. Please add it first.
                </>
              )}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setConversionPrompt(null)}>
                Close
              </Button>
              <Link href={`/products/${conversionPrompt.productId}`} target="_blank" rel="noreferrer">
                <Button>Open product page</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900">Receiving recorded</h3>
            <p className="mt-3 text-sm text-slate-600">
              {message ?? "Goods received successfully. Stock updated."}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button variant="ghost" onClick={() => setShowSuccessModal(false)}>
                Close
              </Button>
              <Link href="/products" onClick={() => setShowSuccessModal(false)}>
                <Button>View stock</Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
