import { requireTenantRole } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InviteUserToggle } from "@/components/users/InviteUserToggle";
import { UserDirectory } from "@/components/users/UserDirectory";

export default async function UsersPage() {
  await requireTenantRole(["admin"]);
  return (
    <div className="space-y-6 w-full min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold text-slate-900">Team members</h1>
          <p className="text-sm text-slate-500">Invite and manage roles for your warehouse team.</p>
        </div>
        <div className="flex-shrink-0">
          <InviteUserToggle />
        </div>
      </div>
      <Card className="w-full min-w-0">
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          <UserDirectory />
        </CardContent>
      </Card>
    </div>
  );
}

