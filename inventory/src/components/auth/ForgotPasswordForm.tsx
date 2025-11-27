"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export const ForgotPasswordForm = () => {
  const supabase = createSupabaseBrowserClient();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "sent" | "error">(
    "idle",
  );
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("submitting");
    setMessage(null);

    const redirectTo =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") + "/reset-password";

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });

    if (error) {
      setStatus("error");
      setMessage(error.message);
      return;
    }

    setStatus("sent");
    setMessage("If an account exists, a reset link has been sent.");
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <label className="text-sm text-slate-500">
        Email address
        <Input
          className="mt-1"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <Button
        type="submit"
        disabled={status === "submitting" || !email}
        isLoading={status === "submitting"}
        className="w-full"
      >
        Send reset link
      </Button>
      {message && (
        <p
          className={`text-center text-sm ${
            status === "error" ? "text-rose-600" : "text-emerald-600"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
};


