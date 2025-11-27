import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { requireSuperAdmin } from "@/lib/auth";

export const loadTenants = async () => {
  await requireSuperAdmin();
  const supabase = createSupabaseServiceClient();

  const [tenants, subscriptions] = await Promise.all([
    supabase.from("tenants").select("id, name, slug, status, created_at"),
    supabase.from("subscriptions").select("tenant_id, status"),
  ]);

  const subscriptionMap = new Map(
    (subscriptions.data ?? []).map((sub) => [sub.tenant_id, sub.status]),
  );

  return (tenants.data ?? []).map((tenant) => ({
    ...tenant,
    subscription_status: subscriptionMap.get(tenant.id) ?? "inactive",
  }));
};

export const loadTenantDetail = async (tenantId: string) => {
  await requireSuperAdmin();
  const supabase = createSupabaseServiceClient();

  const [tenant, users, subscriptions] = await Promise.all([
    supabase.from("tenants").select("*").eq("id", tenantId).single(),
    supabase.from("tenant_users").select("email, status").eq("tenant_id", tenantId),
    supabase.from("subscriptions").select("*").eq("tenant_id", tenantId).order("created_at"),
  ]);

  return {
    tenant: tenant.data,
    users: users.data ?? [],
    subscriptions: subscriptions.data ?? [],
  };
};

