import { notFound } from "next/navigation";
import { loadTenantDetail } from "@/lib/data/superadmin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Params {
  tenantId: string;
}

export default async function TenantDetailPage({ params }: { params: Params }) {
  const data = await loadTenantDetail(params.tenantId);
  if (!data.tenant) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{data.tenant.name}</h1>
          <p className="text-sm text-slate-500">Status: {data.tenant.status}</p>
        </div>
        <Badge variant="secondary">{data.tenant.slug}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Subscription history</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {data.subscriptions.map((sub) => (
            <div key={sub.id} className="flex justify-between">
              <span>{sub.plan_id}</span>
              <span className="capitalize">{sub.status}</span>
            </div>
          ))}
          {!data.subscriptions.length && (
            <p className="text-slate-500">No subscription records.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {data.users.map((user) => (
            <div key={user.email} className="flex justify-between">
              <span>{user.email}</span>
              <span className="capitalize text-slate-500">{user.status}</span>
            </div>
          ))}
          {!data.users.length && <p className="text-slate-500">No users onboarded.</p>}
        </CardContent>
      </Card>
    </div>
  );
}


