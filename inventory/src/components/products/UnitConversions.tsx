"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProductUnitConversion } from "@/types/database";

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
  from_unit: z.string().min(1, "From unit is required"),
  to_unit: z.string().min(1, "To unit is required"),
  conversion_rate: z.coerce.number().positive("Must be greater than 0"),
}).refine((data) => data.from_unit !== data.to_unit, {
  message: "From unit and to unit must be different",
  path: ["to_unit"],
});

type FormValues = z.infer<typeof schema>;

interface Props {
  productId: string;
  baseUnit: string;
  conversions: ProductUnitConversion[];
}

export const UnitConversions = ({ productId, baseUnit, conversions }: Props) => {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      from_unit: "",
      to_unit: "",
      conversion_rate: 1,
    },
  });

  // Watch unit selections to auto-set conversion rate for unit <-> pcs
  const fromUnit = form.watch("from_unit");
  const toUnit = form.watch("to_unit");

  useEffect(() => {
    // If converting between "unit" and "pcs", always set to 1
    if (
      (fromUnit === "unit" && toUnit === "pcs") ||
      (fromUnit === "pcs" && toUnit === "unit")
    ) {
      form.setValue("conversion_rate", 1);
    }
  }, [fromUnit, toUnit, form]);

  // Get all units that are used in conversions (including base unit)
  const usedUnits = new Set<string>([baseUnit]);
  conversions.forEach((c) => {
    usedUnits.add(c.from_unit);
    usedUnits.add(c.to_unit);
  });

  // All available units for selection
  const allUnits = UNITS.map((u) => u.value);

  const onSubmit = async (values: FormValues) => {
    setStatus(null);

    // Enforce unit = 1 pcs rule
    if (
      (values.from_unit === "unit" && values.to_unit === "pcs") ||
      (values.from_unit === "pcs" && values.to_unit === "unit")
    ) {
      if (values.conversion_rate !== 1) {
        setStatus("Error: 1 unit must always equal 1 pcs (lowest breakdown)");
        return;
      }
    }

    const response = await fetch(`/api/products/${productId}/conversions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (response.ok) {
      setStatus("Conversion added successfully");
      form.reset({ from_unit: "", to_unit: "", conversion_rate: 1 });
      router.refresh();
    } else {
      const body = await response.json().catch(() => ({}));
      setStatus(body.error ?? "Unable to add conversion");
    }
  };

  const handleDelete = async (conversionId: string) => {
    if (!confirm("Are you sure you want to delete this conversion?")) return;

    setDeleting(conversionId);
    const response = await fetch(
      `/api/products/${productId}/conversions?id=${conversionId}`,
      {
        method: "DELETE",
      },
    );

    if (response.ok) {
      router.refresh();
    } else {
      setStatus("Unable to delete conversion");
    }
    setDeleting(null);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium text-slate-900">Unit Conversions</h3>
        <p className="text-xs text-slate-500">
          Base unit: <span className="font-medium">{baseUnit}</span>
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Define conversions between any units. Example: 1 carton = 12 pcs
        </p>
        <p className="text-xs text-blue-600 mt-1 font-medium">
          Note: 1 unit always equals 1 pcs (lowest unit breakdown)
        </p>
      </div>

      {conversions.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-700">Existing Conversions</div>
          <div className="space-y-1">
            {conversions.map((conv) => (
              <div
                key={conv.id}
                className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
              >
                <span>
                  <span className="font-medium">1 {conv.from_unit}</span> ={" "}
                  <span className="font-medium">{conv.conversion_rate}</span> {conv.to_unit}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(conv.id)}
                  disabled={deleting === conv.id}
                  className="h-7 text-xs"
                >
                  {deleting === conv.id ? "Deleting..." : "Delete"}
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <form className="space-y-3 border-t border-slate-200 pt-4" onSubmit={form.handleSubmit(onSubmit)}>
        <div className="text-xs font-medium text-slate-700">Add New Conversion</div>
        <div className="grid grid-cols-3 gap-3">
          <label className="text-sm">
            <span className="text-slate-500">From Unit</span>
            <select
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              {...form.register("from_unit")}
            >
              <option value="">Select unit</option>
              {allUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {UNITS.find((u) => u.value === unit)?.label || unit}
                </option>
              ))}
            </select>
            {form.formState.errors.from_unit && (
              <p className="mt-1 text-xs text-rose-600">{form.formState.errors.from_unit.message}</p>
            )}
          </label>

          <label className="text-sm">
            <span className="text-slate-500">Equals</span>
            <Input
              className="mt-1"
              type="number"
              step="0.0001"
              min="0.0001"
              {...form.register("conversion_rate")}
              placeholder="e.g., 12"
              disabled={
                (fromUnit === "unit" && toUnit === "pcs") ||
                (fromUnit === "pcs" && toUnit === "unit")
              }
            />
            {(fromUnit === "unit" && toUnit === "pcs") ||
            (fromUnit === "pcs" && toUnit === "unit") ? (
              <p className="mt-1 text-xs text-blue-600">
                Note: 1 unit always equals 1 pcs (lowest breakdown)
              </p>
            ) : null}
            {form.formState.errors.conversion_rate && (
              <p className="mt-1 text-xs text-rose-600">
                {form.formState.errors.conversion_rate.message}
              </p>
            )}
          </label>

          <label className="text-sm">
            <span className="text-slate-500">To Unit</span>
            <select
              className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
              {...form.register("to_unit")}
            >
              <option value="">Select unit</option>
              {allUnits.map((unit) => (
                <option key={unit} value={unit}>
                  {UNITS.find((u) => u.value === unit)?.label || unit}
                </option>
              ))}
            </select>
            {form.formState.errors.to_unit && (
              <p className="mt-1 text-xs text-rose-600">{form.formState.errors.to_unit.message}</p>
            )}
          </label>
        </div>

        <Button type="submit" size="sm" isLoading={form.formState.isSubmitting}>
          Add Conversion
        </Button>

        {status && (
          <p
            className={`text-xs ${
              status.includes("successfully") ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {status}
          </p>
        )}
      </form>
    </div>
  );
};
