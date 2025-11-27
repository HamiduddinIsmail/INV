"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { QRCodeScanner } from "@/components/scanner/QRCodeScanner";
import { Package, Barcode, Image as ImageIcon, Settings, AlertCircle, CheckCircle2, Upload, Scan, X } from "lucide-react";

const UNITS = [
  { value: "pcs", label: "Pieces (pcs)" },
  { value: "box", label: "Box" },
  { value: "carton", label: "Carton" },
  { value: "pack", label: "Pack" },
  { value: "unit", label: "Unit" },
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "l", label: "Liter (l)" },
  { value: "ml", label: "Milliliter (ml)" },
  { value: "m", label: "Meter (m)" },
  { value: "cm", label: "Centimeter (cm)" },
  { value: "dozen", label: "Dozen" },
];

const schema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  description: z.string().optional(),
  unit: z.enum(["pcs", "box", "carton", "pack", "unit", "kg", "g", "l", "ml", "m", "cm", "dozen"]).default("pcs"),
  min_stock: z.coerce.number().int().min(0).default(0),
  image_url: z.string().url().optional().or(z.literal("")),
  barcode: z.string().optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  onSuccess?: () => void;
}

export const ProductForm = ({ onSuccess }: Props = {}) => {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: "",
      name: "",
      description: "",
      unit: "pcs",
      min_stock: 0,
      image_url: "",
      barcode: "",
    },
  });

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setStatus(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/products/upload", {
        method: "POST",
        body: formData,
      });

      if (response.ok) {
        const { url } = await response.json();
        form.setValue("image_url", url);
        setPreviewUrl(url);
        setStatus("Image uploaded successfully");
      } else {
        const body = await response.json().catch(() => ({}));
        setStatus(body.error ?? "Image upload failed");
      }
    } catch (error) {
      setStatus("Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: FormValues) => {
    setStatus(null);
    const response = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (response.ok) {
      setStatus("Product added successfully");
      form.reset({ unit: "pcs", min_stock: 0, image_url: "", barcode: "" });
      setPreviewUrl(null);
      setShowBarcodeScanner(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
      onSuccess?.();
    } else {
      const body = await response.json().catch(() => ({}));
      setStatus(body.error ?? "Unable to add product");
    }
  };

  return (
    <form className="space-y-6" onSubmit={form.handleSubmit(onSubmit)}>
      {/* Basic Information Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <Package className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">Basic Information</h3>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <label className="block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              SKU <span className="text-rose-500">*</span>
            </span>
            <Input 
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" 
              {...form.register("sku")} 
              required 
              placeholder="Enter product SKU"
            />
            {form.formState.errors.sku && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
                <AlertCircle className="h-3 w-3" />
                {form.formState.errors.sku.message}
              </p>
            )}
          </label>

          <label className="block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              Name <span className="text-rose-500">*</span>
            </span>
            <Input 
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" 
              {...form.register("name")} 
              required 
              placeholder="Enter product name"
            />
            {form.formState.errors.name && (
              <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
                <AlertCircle className="h-3 w-3" />
                {form.formState.errors.name.message}
              </p>
            )}
          </label>

          <label className="block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              Description
            </span>
            <Input 
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" 
              {...form.register("description")} 
              placeholder="Enter product description (optional)"
            />
          </label>
        </div>
      </div>

      {/* Barcode Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <Barcode className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">Barcode</h3>
        </div>

        <label className="block">
          <div className="flex gap-2">
            <Controller
              name="barcode"
              control={form.control}
              render={({ field }) => (
                <Input
                  className="flex-1 h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  {...field}
                  placeholder="Scan or enter barcode"
                />
              )}
            />
            <Button
              type="button"
              variant="secondary"
              onClick={() => setShowBarcodeScanner(!showBarcodeScanner)}
              className="h-10 whitespace-nowrap px-4 border border-slate-300 hover:border-blue-400 hover:bg-blue-50"
            >
              {showBarcodeScanner ? (
                <>
                  <X className="mr-1.5 h-4 w-4" />
                  Cancel
                </>
              ) : (
                <>
                  <Scan className="mr-1.5 h-4 w-4" />
                  Scan
                </>
              )}
            </Button>
          </div>
          {form.formState.errors.barcode && (
            <p className="mt-1.5 flex items-center gap-1 text-xs text-rose-600">
              <AlertCircle className="h-3 w-3" />
              {form.formState.errors.barcode.message}
            </p>
          )}
          {showBarcodeScanner && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4 shadow-sm">
              <p className="mb-3 text-xs font-medium text-slate-700">Point camera at barcode</p>
              <QRCodeScanner
                key="barcode-scanner"
                onResult={(value) => {
                  if (value) {
                    form.setValue("barcode", value, { shouldValidate: true, shouldDirty: true });
                    setShowBarcodeScanner(false);
                  }
                }}
              />
            </div>
          )}
        </label>
      </div>

      {/* Product Photo Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <ImageIcon className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">Product Photo</h3>
        </div>

        <label className="block">
          <div className="space-y-3">
            {previewUrl && (
              <div className="relative h-32 w-32 overflow-hidden rounded-lg border-2 border-slate-200 shadow-sm">
                <Image
                  src={previewUrl}
                  alt="Product preview"
                  fill
                  className="object-cover"
                />
              </div>
            )}
            <div className="relative">
              <Input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="text-xs h-10 border-slate-300 cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
              {uploading && (
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                  <Upload className="h-3.5 w-3.5 animate-pulse" />
                  Uploading image...
                </div>
              )}
              {form.watch("image_url") && !previewUrl && (
                <div className="mt-2 flex items-center gap-2 text-xs text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Image URL set
                </div>
              )}
            </div>
          </div>
        </label>
      </div>

      {/* Inventory Settings Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
          <Settings className="h-4 w-4 text-slate-600" />
          <h3 className="text-sm font-semibold text-slate-900">Inventory Settings</h3>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              Base Unit
            </span>
            <select
              className="h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-colors"
              {...form.register("unit")}
            >
              {UNITS.map((unit) => (
                <option key={unit.value} value={unit.value}>
                  {unit.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2">
              Minimum Stock
            </span>
            <Input
              className="h-10 text-sm border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              type="number"
              {...form.register("min_stock")}
              min={0}
              placeholder="0"
            />
          </label>
        </div>
      </div>

      {/* Submit Button */}
      <div className="pt-4 pb-2 space-y-3">
        <Button 
          type="submit" 
          variant="primary"
          className="h-11 w-full text-sm font-semibold shadow-sm hover:shadow-md transition-all" 
          isLoading={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting ? "Adding Product..." : "Add Product"}
        </Button>

        {status && (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs ${
              status.includes("successfully")
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-rose-50 border-rose-200 text-rose-700"
            }`}
          >
            {status.includes("successfully") ? (
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
            )}
            <span className="font-medium">{status}</span>
          </div>
        )}
      </div>
    </form>
  );
};

