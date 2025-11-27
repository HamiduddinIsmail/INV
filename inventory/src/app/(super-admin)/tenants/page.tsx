import Link from "next/link";
import { loadTenants } from "@/lib/data/superadmin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function SuperAdminTenantsPage() {
  const tenants = await loadTenants();

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Super admin · Tenants</h1>
        <p className="text-sm text-slate-500">Manage company accounts and subscription status.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tenants.length} companies onboarded</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-slate-100">
          {tenants.map((tenant) => (
            <div key={tenant.id} className="flex flex-wrap items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium text-slate-900">{tenant.name}</p>
                <p className="text-xs text-slate-500">
                  {tenant.slug} · joined {new Date(tenant.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={tenant.subscription_status === "active" ? "success" : "warning"}>
                  {tenant.subscription_status}
                </Badge>
                <Link href={`/tenants/${tenant.id}`} className="text-blue-600">
                  Manage
                </Link>
              </div>
            </div>
          ))}
          {!tenants.length && <p className="py-4 text-sm text-slate-500">No tenants yet.</p>}
        </CardContent>
      </Card>
    </div>
  );
}


