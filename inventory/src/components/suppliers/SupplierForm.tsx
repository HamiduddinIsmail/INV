"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Supplier, SupplierStatus } from "@/types/database";

const statuses: SupplierStatus[] = ["active", "on_hold", "archived"];

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().optional(),
  pic: z.string().optional(),
  category: z.string().optional(),
  status: z.enum(statuses),
  complianceExpiry: z.string().optional(),
  notes: z.string().optional(),
  tags: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface SupplierFormProps {
  supplier?: Supplier | null;
  onComplete?: () => void;
}

export const SupplierForm = ({ supplier, onComplete }: SupplierFormProps) => {
  const router = useRouter();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const isEdit = Boolean(supplier);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: supplier?.name ?? "",
      phone: (supplier?.contact as Record<string, string> | undefined)?.phone ?? "",
      email: (supplier?.contact as Record<string, string> | undefined)?.email ?? "",
      address: (supplier?.contact as Record<string, string> | undefined)?.address ?? "",
      pic: (supplier?.contact as Record<string, string> | undefined)?.pic ?? "",
      category: supplier?.category ?? "",
      status: supplier?.status ?? "active",
      complianceExpiry: supplier?.compliance_expiry?.slice(0, 10) ?? "",
      notes: supplier?.notes ?? "",
      tags: supplier?.tags?.join(", ") ?? "",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setStatusMessage(null);
    const contact: Record<string, string> = {};
    if (values.phone) contact.phone = values.phone;
    if (values.email) contact.email = values.email;
    if (values.address) contact.address = values.address;
    if (values.pic) contact.pic = values.pic;

    const payload = {
      name: values.name,
      status: values.status,
      category: values.category || null,
      compliance_expiry: values.complianceExpiry ? new Date(values.complianceExpiry).toISOString() : null,
      notes: values.notes || null,
      tags: values.tags
        ? values.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [],
      contact: Object.keys(contact).length > 0 ? contact : null,
    };

    const response = await fetch(isEdit ? `/api/suppliers/${supplier?.id}` : "/api/suppliers", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      setStatusMessage(isEdit ? "Supplier updated successfully" : "Supplier added successfully");
      if (!isEdit) {
        form.reset({
          name: "",
          phone: "",
          email: "",
          address: "",
          pic: "",
          category: "",
          status: "active",
          complianceExpiry: "",
          notes: "",
          tags: "",
        });
      }
      router.refresh();
      onComplete?.();
    } else {
      const body = await response.json().catch(() => ({}));
      setStatusMessage(body.error ?? "Unable to save supplier");
    }
  };

  return (
    <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
      <label className="text-sm">
        <span className="text-slate-500">Name *</span>
        <Input className="mt-1" {...form.register("name")} required />
        {form.formState.errors.name && (
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.name.message}</p>
        )}
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-slate-500">Phone</span>
          <Input className="mt-1" type="tel" {...form.register("phone")} />
        </label>
        <label className="text-sm">
          <span className="text-slate-500">Email</span>
          <Input className="mt-1" type="email" {...form.register("email")} />
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-rose-600">{form.formState.errors.email.message}</p>
          )}
        </label>
      </div>

      <label className="text-sm">
        <span className="text-slate-500">Address</span>
        <Input className="mt-1" {...form.register("address")} />
      </label>

      <label className="text-sm">
        <span className="text-slate-500">PIC / Contact Person</span>
        <Input className="mt-1" {...form.register("pic")} />
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-slate-500">Status</span>
          <select className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" {...form.register("status")}>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-slate-500">Category</span>
          <Input className="mt-1" placeholder="e.g. Cold chain" {...form.register("category")} />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="text-slate-500">Compliance expiry</span>
          <Input className="mt-1" type="date" {...form.register("complianceExpiry")} />
        </label>
        <label className="text-sm">
          <span className="text-slate-500">Tags</span>
          <Input className="mt-1" placeholder="food, cold chain" {...form.register("tags")} />
          <p className="mt-1 text-xs text-slate-400">Separate tags with commas.</p>
        </label>
      </div>

      <label className="text-sm">
        <span className="text-slate-500">Notes</span>
        <Textarea className="mt-1" rows={3} {...form.register("notes")} />
      </label>

      <Button type="submit" className="w-full" isLoading={form.formState.isSubmitting}>
        {isEdit ? "Save changes" : "Add supplier"}
      </Button>

      {statusMessage && (
        <p
          className={`text-sm ${
            statusMessage.includes("successfully") ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {statusMessage}
        </p>
      )}
    </form>
  );
};

