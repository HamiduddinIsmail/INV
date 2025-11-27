import { requireTenantContext } from "@/lib/auth";
import { SupplierDirectory } from "@/components/suppliers/SupplierDirectory";
import { AddSupplierToggle } from "@/components/suppliers/AddSupplierToggle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function SuppliersPage() {
  const ctx = await requireTenantContext();
  const isAdmin = ctx.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Suppliers</h1>
          <p className="text-sm text-slate-500">Manage your supplier contacts and information.</p>
        </div>
        <div className="flex-shrink-0">
          <AddSupplierToggle isAdmin={isAdmin} />
        </div>
      </div>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>All suppliers</CardTitle>
        </CardHeader>
        <CardContent>
          <SupplierDirectory />
        </CardContent>
      </Card>
    </div>
  );
}

