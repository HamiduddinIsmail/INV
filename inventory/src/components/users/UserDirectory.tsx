"use client";

import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import type { RoleName } from "@/types/database";

type TenantUserRow = {
  id: string;
  email: string;
  status: string;
  created_at: string;
  user_id?: string | null;
  invited_by?: string | null;
  role: RoleName;
};

const pageSizes = [10, 20, 50];
const statusLabels: Record<string, string> = {
  active: "Active",
  inactive: "Inactive",
  pending: "Pending invite",
};

const statusColors: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  inactive: "bg-slate-200 text-slate-600",
  pending: "bg-amber-50 text-amber-700",
};

export const UserDirectory = () => {
  const [users, setUsers] = useState<TenantUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizes[0]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | RoleName>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "pending">("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState<TenantUserRow | null>(null);
  const [editRole, setEditRole] = useState<RoleName>("staff");
  const [editStatus, setEditStatus] = useState<"active" | "inactive">("active");
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  useEffect(() => {
    const handle = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(handle);
  }, [searchInput]);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(pageSize),
          role: roleFilter,
          status: statusFilter,
        });
        if (search) params.set("search", search);
        const response = await fetch(`/api/tenant-users?${params.toString()}`);
        if (!response.ok) {
          throw new Error("Failed to load users");
        }
        const body = await response.json();
        setUsers(body.data ?? []);
        setTotal(body.total ?? 0);
      } catch (err: any) {
        setError(err.message ?? "Unable to load users");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [page, pageSize, roleFilter, statusFilter, search, refreshKey]);

  useEffect(() => {
    if (editing) {
      setEditRole(editing.role);
      setEditStatus(editing.status === "inactive" ? "inactive" : "active");
    }
  }, [editing]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total, pageSize]);

  const refresh = () => setRefreshKey((key) => key + 1);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    setActionMessage(null);
    const payload: Record<string, unknown> = {};
    if (editing.role !== editRole) payload.role = editRole;
    if (editing.user_id && editing.status !== editStatus) payload.status = editStatus;
    try {
      const response = await fetch(`/api/tenant-users/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? "Unable to update user");
      }
      setEditing(null);
      refresh();
    } catch (err: any) {
      setActionMessage(err.message ?? "Unable to update user");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <Input
            placeholder="Search by email"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            className="max-w-sm"
          />
          <select
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value as "all" | RoleName);
              setPage(1);
            }}
          >
            <option value="all">All roles</option>
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
          <select
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as "all" | "active" | "inactive" | "pending");
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="pending">Pending invite</option>
          </select>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <span>Rows:</span>
          <select
            className="rounded-md border border-slate-200 px-2 py-1 text-sm"
            value={pageSize}
            onChange={(event) => {
              setPageSize(Number(event.target.value));
              setPage(1);
            }}
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <THead>
            <TR>
              <TH>User</TH>
              <TH>Role</TH>
              <TH>Status</TH>
              <TH>Invited</TH>
              <TH>Actions</TH>
            </TR>
          </THead>
          <TBody>
            {loading ? (
              <TR>
                <TD colSpan={5} className="py-6 text-center text-sm text-slate-500">
                  Loading users...
                </TD>
              </TR>
            ) : error ? (
              <TR>
                <TD colSpan={5} className="py-6 text-center text-sm text-rose-600">
                  {error}
                </TD>
              </TR>
            ) : users.length === 0 ? (
              <TR>
                <TD colSpan={5} className="py-6 text-center text-sm text-slate-500">
                  No users found.
                </TD>
              </TR>
            ) : (
              users.map((user) => (
                <TR key={user.id}>
                  <TD>
                    <div className="font-medium text-slate-900">{user.email}</div>
                    <p className="text-xs text-slate-500">{user.user_id ? "Registered" : "Invite pending"}</p>
                  </TD>
                  <TD className="text-sm capitalize text-slate-600">{user.role}</TD>
                  <TD>
                    <Badge className={statusColors[user.status] ?? "bg-slate-100 text-slate-600"}>
                      {statusLabels[user.status] ?? user.status}
                    </Badge>
                  </TD>
                  <TD className="text-sm text-slate-500">
                    {new Date(user.created_at).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </TD>
                  <TD>
                    <Button variant="ghost" size="sm" onClick={() => setEditing(user)}>
                      Edit
                    </Button>
                  </TD>
                </TR>
              ))
            )}
          </TBody>
        </Table>
      </div>

      <div className="flex items-center justify-between text-sm text-slate-500">
        <div>
          Page {page} of {totalPages}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage((prev) => Math.max(1, prev - 1))} disabled={page === 1}>
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">Edit user</h3>
              <Button variant="ghost" onClick={() => setEditing(null)}>
                Close
              </Button>
            </div>
            <div className="mt-4 space-y-4">
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-sm font-medium text-slate-900">{editing.email}</p>
              </div>
              <label className="text-sm">
                <span className="text-slate-500">Role</span>
                <select
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  value={editRole}
                  onChange={(event) => setEditRole(event.target.value as RoleName)}
                >
                  <option value="staff">Staff</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="text-slate-500">Status</span>
                <select
                  className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm"
                  value={editStatus}
                  onChange={(event) => setEditStatus(event.target.value as "active" | "inactive")}
                  disabled={!editing.user_id}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
                {!editing.user_id && (
                  <p className="mt-1 text-xs text-slate-400">Pending invites cannot be deactivated.</p>
                )}
              </label>
              {actionMessage && <p className="text-sm text-rose-600">{actionMessage}</p>}
              <div className="flex justify-end gap-2">
                <Button variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button onClick={handleSave} isLoading={saving}>
                  Save changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

