import { Award, Bell, Briefcase, CheckCheck, Code2, Megaphone, UserCheck, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, getStoredToken } from "../lib/api";

export interface NotificationItem {
  id: string;
  kind: "notice" | "feed_project" | "feed_achievement" | "feed_internship" | string;
  title: string;
  message: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationListResponse {
  items: NotificationItem[];
  unread_count: number;
}

function relativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function KindIcon({ kind }: { kind: string }) {
  if (kind === "verification_request") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
        <UserCheck className="h-4 w-4" />
      </span>
    );
  }
  if (kind === "notice") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
        <Megaphone className="h-4 w-4" />
      </span>
    );
  }
  if (kind === "feed_project") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
        <Code2 className="h-4 w-4" />
      </span>
    );
  }
  if (kind === "feed_internship") {
    return (
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
        <Briefcase className="h-4 w-4" />
      </span>
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
      <Award className="h-4 w-4" />
    </span>
  );
}

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toast, setToast] = useState<NotificationItem | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!getStoredToken()) return;
    try {
      const res = await apiRequest<NotificationListResponse>("/notifications?limit=20");
      if (res && Array.isArray(res.items)) {
        setItems(res.items);
        setUnreadCount(Number(res.unread_count) || 0);
      }
    } catch {
      // Fail silently so background notifications never block primary UI
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Real-time Server-Sent Events subscription
  useEffect(() => {
    const token = getStoredToken();
    if (!token || typeof EventSource === "undefined") return;

    const apiBase = import.meta.env.VITE_API_URL || "/api/v1";
    const url = `${apiBase}/notifications/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);

    es.onmessage = (event) => {
      try {
        const incoming = JSON.parse(event.data) as NotificationItem;
        if (!incoming?.id) return;
        setItems((prev) =>
          prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev].slice(0, 20)
        );
        setUnreadCount((prev) => prev + 1);
        setToast(incoming);
        if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = window.setTimeout(() => setToast(null), 5500);
      } catch {
        // Ignore malformed payloads
      }
    };

    return () => {
      es.close();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    const onPointer = (e: Event) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const openNotification = async (item: NotificationItem) => {
    setOpen(false);
    setToast(null);
    if (!item.is_read) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await apiRequest(`/notifications/${item.id}/read`, { method: "POST" });
      } catch {
        // Ignore transient failure
      }
    }
    navigate(item.link || "/campus");
  };

  const markAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
    try {
      await apiRequest("/notifications/read-all", { method: "POST" });
    } catch {
      // Ignore transient failure
    }
  };

  return (
    <>
      <div className="relative" ref={panelRef}>
        <button
          type="button"
          onClick={() => {
            setOpen((prev) => !prev);
            if (!open) loadNotifications();
          }}
          aria-label="Notifications"
          aria-expanded={open}
          title="Notifications"
          className="relative flex rounded-full p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="absolute -right-12 top-12 z-40 w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:right-0">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center text-xs text-slate-500">
                  You’re all caught up. Live updates from notices and the campus feed will appear here.
                </div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openNotification(item)}
                    className={
                      "flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 " +
                      (item.is_read ? "bg-white" : "bg-brand-50/40")
                    }
                  >
                    <KindIcon kind={item.kind} />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-xs font-semibold text-slate-900">
                        {item.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {relativeTime(item.created_at)}
                      </p>
                    </div>
                    {!item.is_read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex w-[min(92vw,340px)] items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xl"
        >
          <KindIcon kind={toast.kind} />
          <button
            type="button"
            onClick={() => openNotification(toast)}
            className="min-w-0 flex-1 text-left"
          >
            <p className="line-clamp-1 text-xs font-bold text-slate-900">{toast.title}</p>
            <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{toast.message}</p>
          </button>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
