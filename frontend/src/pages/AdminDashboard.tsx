import { Ban, CheckCircle2, Clock, RefreshCw, Search, ShieldCheck, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Layout } from "../components/Layout";
import { StatusBadge } from "../components/StatusBadge";
import { apiRequest } from "../lib/api";
import type { AccountStatus, AdminStats, User, UserRole } from "../types";

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState<AccountStatus | "">("pending_approval");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (roleFilter) params.set("role", roleFilter);
      if (search.trim()) params.set("search", search.trim());
      const [statsRes, usersRes] = await Promise.all([
        apiRequest<AdminStats>("/admin/stats"),
        apiRequest<User[]>(`/admin/users?${params.toString()}`),
      ]);
      setStats(statsRes);
      setUsers(usersRes);
    } catch {
      setError("Could not update the account list. Choose Refresh to try again.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, roleFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAction = async (
    userId: string,
    action: "approve" | "reject" | "suspend" | "reactivate",
    reason?: string
  ) => {
    setBusyId(userId);
    try {
      await apiRequest<User>(`/admin/users/${userId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ action, reason }),
      });
      await loadData();
    } catch {
      setError("Account update failed. Refresh the list and check the status before trying again.");
    } finally {
      setBusyId(null);
    }
  };

  const statCards = [
    { label: "Pending Approval", value: stats?.pending_approval ?? 0, icon: Clock, tone: "text-amber-600 bg-amber-50" },
    { label: "Active Users", value: stats?.active ?? 0, icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50" },
    { label: "Students", value: stats?.students ?? 0, icon: ShieldCheck, tone: "text-indigo-600 bg-indigo-50" },
    { label: "Faculty", value: stats?.faculty ?? 0, icon: ShieldCheck, tone: "text-slate-700 bg-slate-100" },
  ];

  return (
    <Layout>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Verification Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Check registration details before approving access. Choose All Statuses to find existing accounts.
          </p>
        </div>
        <button onClick={loadData} className="btn-secondary">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-rose-700">{error}</p>}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card flex items-center gap-4 p-5">
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${c.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">{c.value}</div>
                <div className="text-xs font-medium text-slate-500">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-slate-50/70 p-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or email..."
              className="input-field !pl-9"
            />
          </div>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as AccountStatus | "")}
            className="input-field !w-auto"
          >
            <option value="">All Statuses</option>
            <option value="pending_approval">Pending Approval</option>
            <option value="active">Active</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as UserRole | "")}
            className="input-field !w-auto"
          >
            <option value="">All Roles</option>
            <option value="student">Students</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Admins</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Department / ID</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    Loading accounts...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                    No accounts match your filters.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-medium text-slate-900">{u.full_name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-5 py-3.5 capitalize text-slate-700">{u.role}</td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800">{u.department || "—"}</div>
                      <div className="text-xs text-slate-500">{u.identifier || ""}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={u.status} />
                      {u.rejection_reason && (
                        <div className="mt-1 text-xs text-rose-600">{u.rejection_reason}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {u.status === "pending_approval" && (
                          <>
                            <button
                              disabled={busyId === u.id}
                              onClick={() => handleAction(u.id, "approve")}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                            <button
                              disabled={busyId === u.id}
                              onClick={() =>
                                handleAction(u.id, "reject", "Could not verify details")
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </>
                        )}
                        {u.status === "active" && u.role !== "admin" && (
                          <button
                            disabled={busyId === u.id}
                            onClick={() => { if (window.confirm("Suspend access for " + u.full_name + "? Choose Activate to restore access later.")) handleAction(u.id, "suspend"); }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            Suspend
                          </button>
                        )}
                        {(u.status === "rejected" || u.status === "suspended") && (
                          <button
                            disabled={busyId === u.id}
                            onClick={() => handleAction(u.id, "reactivate")}
                            className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Activate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
