"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Stage = "awaiting" | "ready" | "success" | "error";

const getRecoveryCode = () => {
  if (typeof window === "undefined") return null;
  
  // Check for code in query params (PKCE flow)
  const searchParams = new URLSearchParams(window.location.search);
  const code = searchParams.get("code");
  if (code) {
    return code;
  }
  
  // Try hash first (legacy token-based flow)
  const hash = window.location.hash.substring(1);
  if (hash) {
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    const type = params.get("type");
    if (accessToken && refreshToken && type === "recovery") {
      return { accessToken, refreshToken, type: "tokens" };
    }
  }
  
  // Fallback to query params for tokens (some email clients might strip hash)
  const accessToken = searchParams.get("access_token");
  const refreshToken = searchParams.get("refresh_token");
  const type = searchParams.get("type");
  if (accessToken && refreshToken && type === "recovery") {
    return { accessToken, refreshToken, type: "tokens" };
  }
  
  return null;
};

export const ResetPasswordForm = () => {
  const supabase = createSupabaseBrowserClient();
  const initialCode = getRecoveryCode();
  const [stage, setStage] = useState<Stage>(
    initialCode ? "awaiting" : "error",
  );
  const [message, setMessage] = useState<string | null>(
    initialCode
      ? "Validating reset link..."
      : "Reset link is missing authentication tokens. Ensure the redirect URL is configured in Supabase (Authentication → URL Configuration). Click the link directly from your email, or request a new reset link.",
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    const recoveryData = getRecoveryCode();
    
    // First, check if Supabase already established a session from the code
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        // Session already exists, user can proceed
        setStage("ready");
        setMessage("Enter your new password.");
        return;
      }
      
      // No session yet, need to verify the code
      if (!recoveryData) {
        console.error("Reset code/tokens not found. Full URL:", window.location.href);
        console.error("Hash:", window.location.hash);
        console.error("Search:", window.location.search);
        return;
      }

      // Handle password recovery OTP verification flow
      if (typeof recoveryData === "string") {
        const searchParams = new URLSearchParams(window.location.search);
        const email = searchParams.get("email");
        
        supabase.auth
          .verifyOtp({
            token: recoveryData,
            type: "recovery",
            ...(email && { email }),
          })
          .then(({ error }) => {
            if (error) {
              console.error("OTP verification error:", error);
              setStage("error");
              setMessage(
                `Verification error: ${error.message}. The reset link may have expired. Please request a new reset link.`,
              );
            } else {
              setStage("ready");
              setMessage("Enter your new password.");
            }
          })
          .catch((error) => {
            console.error("OTP verification exception:", error);
            setStage("error");
            setMessage(`Error: ${error.message}. Please request a new reset link.`);
          });
        return;
      }
    });

    // Handle legacy token-based flow
    if (recoveryData.type === "tokens") {
      supabase.auth
        .setSession({
          access_token: recoveryData.accessToken,
          refresh_token: recoveryData.refreshToken,
        })
        .then(({ error }) => {
          if (error) {
            console.error("Session setup error:", error);
            setStage("error");
            setMessage(`Session error: ${error.message}. Please request a new reset link.`);
          } else {
            setStage("ready");
            setMessage("Enter your new password.");
          }
        })
        .catch((error) => {
          console.error("Session setup exception:", error);
          setStage("error");
          setMessage(`Error: ${error.message}. Please request a new reset link.`);
        });
    }
  }, [supabase.auth]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (password !== confirm) {
      setStage("error");
      setMessage("Passwords do not match.");
      return;
    }
    setStage("awaiting");
    setMessage("Updating password...");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setStage("error");
      setMessage(error.message);
      return;
    }
    setStage("success");
    setMessage("Password updated. You can now log in.");
  };

  const disabled = stage !== "ready" || !password || password.length < 8;

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <label className="text-sm text-slate-500">
        New password
        <Input
          className="mt-1"
          type="password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={stage !== "ready"}
          aria-invalid={stage === "error" ? "true" : undefined}
        />
      </label>
      <label className="text-sm text-slate-500">
        Confirm password
        <Input
          className="mt-1"
          type="password"
          minLength={8}
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          disabled={stage !== "ready"}
          aria-invalid={stage === "error" ? "true" : undefined}
        />
      </label>
      <Button type="submit" disabled={disabled} isLoading={stage === "awaiting"}>
        Update password
      </Button>
      {message && (
        <div className="space-y-2">
          <p
            className={`text-sm ${
              stage === "error" ? "text-rose-600" : "text-slate-600"
            }`}
          >
            {message}
          </p>
          {stage === "error" && (
            <a
              href="/forgot-password"
              className="text-sm text-blue-600 hover:underline"
            >
              Request a new reset link
            </a>
          )}
        </div>
      )}
    </form>
  );
};


