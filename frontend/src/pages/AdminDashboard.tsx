import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  GraduationCap,
  Newspaper,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { Layout } from "../components/Layout";
import { Pagination } from "../components/Pagination";
import { StatusBadge } from "../components/StatusBadge";
import { apiRequest } from "../lib/api";
import type { AccountStatus, AdminStats, User, UserRole } from "../types";

const STATUS_TABS: { value: AccountStatus | ""; label: string }[] = [
  { value: "pending_approval", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "", label: "All Users" },
];

export function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState<AccountStatus | "">("pending_approval");
  const [roleFilter, setRoleFilter] = useState<UserRole | "">("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [error, setError] = useState("");

  useEffect(() => {
    setPage(1);
  }, [statusFilter, roleFilter, search]);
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

  const totalPeople = Math.max(1, (stats?.students ?? 0) + (stats?.faculty ?? 0));
  const studentPct = Math.round(((stats?.students ?? 0) / totalPeople) * 100);

  const statCards = [
    {
      label: "Pending Approval",
      value: stats?.pending_approval ?? 0,
      icon: Clock,
      tone: "text-amber-700 bg-amber-50 border-amber-200",
      onClick: () => {
        setStatusFilter("pending_approval");
        setRoleFilter("");
      },
      active: statusFilter === "pending_approval" && roleFilter === "",
    },
    {
      label: "Active Users",
      value: stats?.active ?? 0,
      icon: CheckCircle2,
      tone: "text-emerald-700 bg-emerald-50 border-emerald-200",
      onClick: () => {
        setStatusFilter("active");
        setRoleFilter("");
      },
      active: statusFilter === "active" && roleFilter === "",
    },
    {
      label: "Students",
      value: stats?.students ?? 0,
      icon: GraduationCap,
      tone: "text-brand-700 bg-brand-50 border-brand-200",
      onClick: () => {
        setStatusFilter("");
        setRoleFilter("student");
      },
      active: roleFilter === "student",
    },
    {
      label: "Faculty",
      value: stats?.faculty ?? 0,
      icon: Users,
      tone: "text-indigo-700 bg-indigo-50 border-indigo-200",
      onClick: () => {
        setStatusFilter("");
        setRoleFilter("faculty");
      },
      active: roleFilter === "faculty",
    },
  ];

  return (
    <Layout>
      {/* Executive Command Banner */}
      <section className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#133836] to-brand-900 px-6 py-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">
              <ShieldCheck className="h-3.5 w-3.5" /> Administrator Console
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
              Account Verifications &amp; Governance
            </h1>
            <p className="mt-0.5 text-sm text-slate-200/90">
              Review registrations, verify access, and jump straight into submissions or the
              Annual Newsletter Studio.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <Link
              to="/admin/newsletters"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-300"
            >
              <Newspaper className="h-3.5 w-3.5" />
              Newsletter Studio
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </p>
      )}

      {/* Interactive KPI Filter Strip */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.label}
              type="button"
              onClick={c.onClick}
              className={`card flex items-center justify-between gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                c.active ? "border-brand-600 ring-2 ring-brand-500/20" : ""
              }`}
            >
              <div>
                <div className="text-xs font-semibold text-slate-500">{c.label}</div>
                <div className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900">
                  {c.value}
                </div>
              </div>
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${c.tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Balanced 12-col Main + Side Panel */}
      <div className="grid gap-5 xl:grid-cols-12">
        {/* Accounts Table */}
        <div className="card overflow-hidden xl:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
            {/* Status Pill Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {STATUS_TABS.map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === tab.value
                      ? "bg-brand-900 text-white shadow-sm"
                      : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name or email..."
                  className="input-field !w-52 !py-1.5 !pl-8 text-xs"
                />
              </div>
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as AccountStatus | "")}
                className="sr-only"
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
                className="input-field !w-auto !py-1.5 text-xs"
              >
                <option value="">All Roles</option>
                <option value="student">Students</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Admins</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50/50 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">User</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Department / ID</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                      Loading accounts...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                      No accounts match your filters.
                    </td>
                  </tr>
                ) : (
                  users.slice((page - 1) * pageSize, page * pageSize).map((u) => (
                    <tr key={u.id} className="transition hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.full_name} src={u.avatar_url} size={34} />
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-900">{u.full_name}</div>
                            <div className="truncate text-xs text-slate-500">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                            u.role === "admin"
                              ? "bg-slate-900 text-white"
                              : u.role === "faculty"
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-brand-50 text-brand-700"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-medium text-slate-800">{u.department || "—"}</div>
                        <div className="text-[11px] text-slate-500">{u.identifier || ""}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={u.status} />
                        {u.rejection_reason && (
                          <div className="mt-1 text-[11px] text-rose-600">{u.rejection_reason}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {u.status === "pending_approval" && (
                            <>
                              <button
                                disabled={busyId === u.id}
                                onClick={() => handleAction(u.id, "approve")}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                disabled={busyId === u.id}
                                onClick={() =>
                                  handleAction(u.id, "reject", "Could not verify details")
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                          {u.status === "active" && u.role !== "admin" && (
                            <button
                              disabled={busyId === u.id}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Suspend access for " +
                                      u.full_name +
                                      "? Choose Activate to restore access later."
                                  )
                                ) {
                                  handleAction(u.id, "suspend");
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Suspend
                            </button>
                          )}
                          {(u.status === "rejected" || u.status === "suspended") && (
                            <button
                              disabled={busyId === u.id}
                              onClick={() => handleAction(u.id, "reactivate")}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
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
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={users.length}
            onPageChange={setPage}
            className="mt-3"
          />
        </div>

        {/* Right Side Panel: Ratio & Quick Actions */}
        <aside className="space-y-4 xl:col-span-3">
          <div className="card p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Account Mix
            </h2>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900">
                {stats?.total_users ?? 0}
              </span>
              <span className="text-xs text-slate-500">total accounts</span>
            </div>
            <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="bg-brand-600 transition-all"
                style={{ width: `${studentPct}%` }}
                title="Students"
              />
              <div
                className="bg-indigo-500 transition-all"
                style={{ width: `${100 - studentPct}%` }}
                title="Faculty"
              />
            </div>
            <div className="mt-2.5 flex justify-between text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-brand-600" />
                Students ({stats?.students ?? 0})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                Faculty ({stats?.faculty ?? 0})
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
              <div className="rounded-lg bg-rose-50 py-2">
                <div className="font-bold text-rose-700">{stats?.rejected ?? 0}</div>
                <div className="text-[11px] text-rose-600">Rejected</div>
              </div>
              <div className="rounded-lg bg-slate-100 py-2">
                <div className="font-bold text-slate-700">{stats?.suspended ?? 0}</div>
                <div className="text-[11px] text-slate-500">Suspended</div>
              </div>
            </div>
          </div>

          <div className="card p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Quick Workflows
            </h2>
            <div className="mt-3 space-y-2">
              {[
                { to: "/admin/newsletters", label: "Annual Newsletter Studio", desc: "Design & export PDFs" },
                { to: "/contributions", label: "Review Submissions", desc: "Approve campus stories" },
                { to: "/directory", label: "Browse Portfolios", desc: "Explore student work" },
                { to: "/notices", label: "Post a Notice", desc: "Broadcast updates" },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 transition hover:border-brand-300 hover:bg-brand-50/40"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">{item.label}</div>
                    <div className="text-[11px] text-slate-500">{item.desc}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </Layout>
  );
}
