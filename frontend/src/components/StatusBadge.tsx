import type { AccountStatus } from "../types";

const CONFIG: Record<AccountStatus, { label: string; classes: string }> = {
  pending_approval: {
    label: "Pending Approval",
    classes: "bg-amber-50 text-amber-700 ring-amber-600/20",
  },
  active: {
    label: "Active",
    classes: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  },
  rejected: {
    label: "Rejected",
    classes: "bg-rose-50 text-rose-700 ring-rose-600/20",
  },
  suspended: {
    label: "Suspended",
    classes: "bg-slate-100 text-slate-700 ring-slate-500/20",
  },
};

export function StatusBadge({ status }: { status: AccountStatus }) {
  const cfg = CONFIG[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}
