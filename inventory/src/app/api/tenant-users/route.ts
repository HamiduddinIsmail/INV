import { NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantRole } from "@/lib/auth";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import type { RoleName } from "@/types/database";

const querySchema = z.object({
  search: z.string().optional(),
  role: z.enum(["all", "staff", "manager", "admin"]).optional(),
  status: z.enum(["all", "active", "inactive", "pending"]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const GET = async (request: Request) => {
  const ctx = await requireTenantRole(["admin"]);
  const supabase = createSupabaseServiceClient();

  const searchParams = Object.fromEntries(new URL(request.url).searchParams.entries());
  const params = querySchema.parse(searchParams);

  const from = (params.page - 1) * params.limit;
  const to = from + params.limit - 1;

  const { data: rolesData, error: rolesError } = await supabase.from("roles").select("id,name");
  if (rolesError) {
    return NextResponse.json({ error: "Unable to fetch roles" }, { status: 500 });
  }
  const roleIdByName = new Map<string, string>();
  rolesData?.forEach((role) => {
    roleIdByName.set(role.name, role.id);
  });

  let query = supabase
    .from("tenant_users")
    .select("id,email,status,created_at,user_id,invited_by,role_id,roles(name)", { count: "exact" })
    .eq("tenant_id", ctx.tenantId)
    .order("created_at", { ascending: false })
    .range(from, to);

  const roleFilter = params.role ?? "all";
  if (roleFilter !== "all") {
    const roleId = roleIdByName.get(roleFilter);
    if (roleId) {
      query = query.eq("role_id", roleId);
    }
  }

  const statusFilter = params.status ?? "all";
  if (statusFilter === "pending") {
    query = query.is("user_id", null);
  } else if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
    query = query.not("user_id", "is", null);
  }

  const searchTerm = params.search?.trim();
  if (searchTerm) {
    query = query.ilike("email", `%${searchTerm}%`);
  }

  const { data, count, error } = await query;

  if (error) {
    console.error(error);
    return NextResponse.json({ error: "Unable to load users" }, { status: 500 });
  }

  const users =
    data?.map((user) => {
      const roleName = (user.roles?.name as RoleName | undefined) ?? "staff";
      const derivedStatus = !user.user_id ? "pending" : user.status ?? "active";
      return {
        id: user.id,
        email: user.email,
        status: derivedStatus,
        created_at: user.created_at,
        user_id: user.user_id,
        invited_by: user.invited_by,
        role: roleName,
        tenant_status: user.status,
      };
    }) ?? [];

  return NextResponse.json({
    data: users,
    total: count ?? 0,
    page: params.page,
    pageSize: params.limit,
  });
};

