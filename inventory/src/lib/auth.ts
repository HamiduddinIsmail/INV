"use server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RoleName } from "@/types/database";

export interface TenantContext {
  tenantId: string;
  userId: string;
  role: string;
}

export const getTenantContext = async (): Promise<TenantContext | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    console.error("[getTenantContext] No session found");
    return null;
  }

  const { data, error } = await supabase
    .from("tenant_users")
    .select("tenant_id, roles(name)")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[getTenantContext] Query error:", error);
    console.error("[getTenantContext] User ID:", session.user.id);
    return null;
  }

  if (!data) {
    console.error("[getTenantContext] No tenant_users record found");
    console.error("[getTenantContext] User ID:", session.user.id);
    console.error("[getTenantContext] User email:", session.user.email);
    return null;
  }

  return {
    tenantId: data.tenant_id,
    userId: session.user.id,
    role: data.roles?.name ?? "staff",
  };
};

export const requireTenantContext = async () => {
  const ctx = await getTenantContext();
  if (!ctx) {
    throw new Error("Tenant context missing");
  }
  return ctx;
};

export const requireTenantRole = async (roles: RoleName[]) => {
  const ctx = await requireTenantContext();
  if (!roles.includes(ctx.role as RoleName)) {
    throw new Error("Forbidden");
  }
  return ctx;
};

export const requireSuperAdmin = async () => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.user?.email) {
    throw new Error("Not authenticated");
  }

  const superAdminEmails = (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!superAdminEmails.includes(session.user.email.toLowerCase())) {
    throw new Error("Forbidden");
  }

  return session.user;
};


