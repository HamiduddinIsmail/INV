"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { Product } from "@/types/database";
import { QRCodeScanner } from "@/components/scanner/QRCodeScanner";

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
  product: Product;
}

export const ProductEditForm = ({ product }: Props) => {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(product.image_url || null);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: product.sku,
      name: product.name,
      description: product.description || "",
      unit: (product.unit as any) || "pcs",
      min_stock: product.min_stock ?? 0,
      image_url: product.image_url || "",
      barcode: product.barcode || "",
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
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, id: product.id }),
    });

    if (response.ok) {
      setStatus("Product updated successfully");
      router.refresh();
    } else {
      const body = await response.json().catch(() => ({}));
      setStatus(body.error ?? "Unable to update product");
    }
  };

  return (
    <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
      <label className="text-sm">
        <span className="text-slate-500">SKU *</span>
        <Input className="mt-1" {...form.register("sku")} required />
        {form.formState.errors.sku && (
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.sku.message}</p>
        )}
      </label>

      <label className="text-sm">
        <span className="text-slate-500">Name *</span>
        <Input className="mt-1" {...form.register("name")} required />
        {form.formState.errors.name && (
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.name.message}</p>
        )}
      </label>

      <label className="text-sm">
        <span className="text-slate-500">Description</span>
        <Input className="mt-1" {...form.register("description")} />
      </label>

      <label className="text-sm">
        <span className="text-slate-500">Barcode</span>
        <div className="mt-1 flex gap-2">
          <Controller
            name="barcode"
            control={form.control}
            render={({ field }) => (
              <Input
                className="flex-1"
                {...field}
                placeholder="Scan or enter barcode"
              />
            )}
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => setShowBarcodeScanner(!showBarcodeScanner)}
            className="whitespace-nowrap"
          >
            {showBarcodeScanner ? "Cancel" : "Scan"}
          </Button>
        </div>
        {form.formState.errors.barcode && (
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.barcode.message}</p>
        )}
        {showBarcodeScanner && (
          <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs text-slate-600">Point camera at barcode</p>
            <QRCodeScanner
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

      <label className="text-sm">
        <span className="text-slate-500">Product Photo</span>
        <div className="mt-1 space-y-2">
          {previewUrl && (
            <div className="relative h-32 w-32 overflow-hidden rounded-md border border-slate-200">
              <Image
                src={previewUrl}
                alt="Product preview"
                fill
                className="object-cover"
              />
            </div>
          )}
          <Input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={uploading}
            className="text-sm"
          />
          {uploading && <p className="text-xs text-slate-500">Uploading...</p>}
        </div>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          <span className="text-slate-500">Unit</span>
          <select
            className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
            {...form.register("unit")}
          >
            {UNITS.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {unit.label}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="text-slate-500">Min Stock</span>
          <Input
            className="mt-1"
            type="number"
            {...form.register("min_stock")}
            min={0}
            placeholder="0"
          />
        </label>
      </div>

      <Button type="submit" className="w-full" isLoading={form.formState.isSubmitting}>
        Update product
      </Button>

      {status && (
        <p
          className={`text-sm ${
            status.includes("successfully") ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {status}
        </p>
      )}
    </form>
  );
};

