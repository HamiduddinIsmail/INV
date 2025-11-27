"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const schema = z.object({
  email: z.string().email("Invalid email address"),
  role: z.enum(["staff", "manager", "admin"]).default("staff"),
});

type FormValues = z.infer<typeof schema>;

interface InviteUserFormProps {
  onSuccess?: () => void;
}

export const InviteUserForm = ({ onSuccess }: InviteUserFormProps) => {
  const [status, setStatus] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      role: "staff",
    },
  });

  const onSubmit = async (values: FormValues) => {
    setStatus(null);
    const response = await fetch("/api/auth/invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (response.ok) {
      setStatus("Invite sent successfully.");
      form.reset({ email: "", role: values.role });
      onSuccess?.();
    } else {
      const body = await response.json().catch(() => ({}));
      setStatus(body.error ?? "Unable to send invite.");
    }
  };

  return (
    <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
      <label className="text-sm">
        <span className="text-slate-500">Email *</span>
        <Input
          className="mt-1"
          type="email"
          {...form.register("email")}
          placeholder="team@company.com"
          required
        />
        {form.formState.errors.email && (
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.email.message}</p>
        )}
      </label>

      <label className="text-sm">
        <span className="text-slate-500">Role</span>
        <select className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm" {...form.register("role")}>
          <option value="staff">Staff</option>
          <option value="manager">Manager</option>
          <option value="admin">Admin</option>
        </select>
      </label>

      <Button type="submit" className="w-full" isLoading={form.formState.isSubmitting}>
        Send invite
      </Button>

      {status && (
        <p className={`text-sm ${status.includes("successfully") ? "text-emerald-600" : "text-rose-600"}`}>{status}</p>
      )}
    </form>
  );
};

