import { Bot, GraduationCap, LogOut, Newspaper, Search, ShieldCheck, UserCircle } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems =
    user?.role === "admin"
      ? [
          { to: "/admin", label: "Verifications & Users", icon: ShieldCheck },
          { to: "/admin/newsletters", label: "Annual Newsletter", icon: Newspaper },
        ]
      : user?.role === "faculty"
        ? [
            { to: "/faculty", label: "Student Directory", icon: Search },
            { to: "/faculty/rag", label: "AI Portfolio Bot", icon: Bot },
          ]
        : [{ to: "/student", label: "My Portfolio", icon: UserCircle }];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold tracking-tight text-slate-900">CampusFolio</div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  {user?.role || "Portal"}
                </div>
              </div>
            </Link>
            <nav className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "bg-brand-50 text-brand-700"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
          {user && (
            <div className="flex items-center gap-4">
              <div className="hidden text-right sm:block">
                <div className="text-sm font-medium text-slate-900">{user.full_name}</div>
                <div className="text-xs text-slate-500">{user.email}</div>
              </div>
              <button onClick={handleLogout} className="btn-secondary !px-3 !py-1.5 text-xs">
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
