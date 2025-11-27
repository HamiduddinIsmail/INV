"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const FIELDS = [
  { name: "companyName", label: "Company name", type: "text" },
  { name: "fullName", label: "Full name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "password", label: "Password", type: "password" },
] as const;

export const RegisterForm = () => {
  const router = useRouter();
  const [form, setForm] = useState({
    companyName: "",
    fullName: "",
    email: "",
    password: "",
  });
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setLoading(true);
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (response.ok) {
      setStatus("Account created. You can now log in.");
      router.push("/login");
    } else {
      const body = await response.json().catch(() => ({}));
      setStatus(body.error ?? "Registration failed");
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {FIELDS.map((field) => (
        <div key={field.name}>
          <label className="text-sm text-slate-500">{field.label}</label>
          <Input
            className="mt-1"
            type={field.type}
            value={form[field.name]}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, [field.name]: event.target.value }))
            }
            required
          />
        </div>
      ))}
      {status && <p className="text-sm text-slate-600">{status}</p>}
      <Button type="submit" className="w-full" isLoading={loading}>
        Create account
      </Button>
    </form>
  );
};


