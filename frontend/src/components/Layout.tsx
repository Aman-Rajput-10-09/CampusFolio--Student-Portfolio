import { Code2, Menu, X, CircleHelp, Megaphone, Rss, Bot, LogOut, Newspaper, Search, ShieldCheck, UserCircle, Users } from "lucide-react";
import { useRef, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Avatar } from "./Avatar";
import { AvatarPicker } from "./AvatarPicker";
import { NotificationBell } from "./NotificationBell";
import { isUploadedPhoto } from "../lib/avatars";

const tasks: Record<string, string> = {
  "/campus": "Browse projects, internships and achievements shared by students.",
  "/notices": "Read current announcements from faculty and administrators.",
  "/admin": "Check registrations and approve access. An active account can sign in.",
  "/admin/newsletters": "Build an issue from department records, or reopen a saved draft in Studio.",
  "/faculty": "Filter by name, skill or year and open a student’s full portfolio.",
  "/faculty/rag": "Describe the experience you need and check the matching portfolio excerpts.",
  "/student": "Save your profile, then add individual projects and achievements.",
  "/directory": "Explore fellow students' portfolios, projects, skills, and achievements.",
  "/team": "Meet the developers who built CampusFolio for the college.",
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, updateAvatar } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  useEffect(() => {
    if (!avatarOpen || !avatarFile) { setAvatarPreview(""); return; }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile, avatarOpen]);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const help = useRef<HTMLDetailsElement>(null);
  const openAvatarModal = () => {
    setAvatarFile(null);
    setAvatarDraft(user?.avatar_url ?? null);
    setAvatarError("");
    setAvatarOpen(true);
  };
  const saveHeaderAvatar = async () => {
    if (avatarSaving) return;
    setAvatarSaving(true);
    setAvatarError("");
    try {
      await updateAvatar(avatarFile || avatarDraft);
      setAvatarFile(null);
      setAvatarOpen(false);
    } catch (error) {
      setAvatarError(error instanceof Error ? error.message : "Could not update your avatar. Please try again.");
    } finally {
      setAvatarSaving(false);
    }
  };
  useEffect(() => { setMenu(false); }, [location.pathname]);
  useEffect(() => {
    const close = (event: Event) => {
      if (help.current && !help.current.contains(event.target as Node)) help.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  const handleLogout = () => {
    logout();
    navigate("/login");
  };
  const navItems = [
    { to: "/campus", label: "Campus Feed", icon: Rss },
    { to: "/notices", label: "Notice Board", icon: Megaphone },
  ];
  if (user?.role === "admin") {
    navItems.unshift({ to: "/admin", label: "Verifications & Users", icon: ShieldCheck });
    navItems.push({ to: "/admin/newsletters", label: "Annual Newsletter", icon: Newspaper });
  } else if (user?.role === "faculty") {
    navItems.push({ to: "/faculty", label: "Student Directory", icon: Search },
      { to: "/faculty/rag", label: "AI Portfolio Bot", icon: Bot });
  } else {
    navItems.push(
      { to: "/student", label: "My Portfolio", icon: UserCircle },
      { to: "/directory", label: "Explore Peers", icon: Users }
    );
  }
  navItems.push({ to: "/contributions", label: user?.role === "admin" ? "Review submissions" : "Contributions", icon: Newspaper });
  navItems.push({ to: "/team", label: "Team", icon: Code2 });

  return (
    <div className="portal min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[#e0e9ee] bg-white/92 backdrop-blur-lg shadow-[0_1px_12px_rgba(8,47,66,0.04)]">
        <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-x-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex h-16 items-center gap-2.5">
            <img src="/campusfolio.svg" className="h-9 w-9" alt="" />
            <span className="wordmark text-xl font-extrabold">Campus<span className="text-brand-600">Folio</span></span>
          </Link>
          <nav id="main-nav" aria-label="Main" className={(menu ? "grid " : "hidden ") +
            "order-last w-full gap-1 pb-3 sm:flex sm:gap-5 sm:overflow-x-auto sm:pb-0 xl:order-none xl:w-auto xl:gap-6"}>
            {navItems.map(({ icon: Icon, to, label }) => {
              const active = location.pathname === to;
              return <Link to={to} key={to} onClick={() => setMenu(false)} aria-current={active ? "page" : undefined}
                className={"flex h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-semibold transition-colors sm:rounded-none sm:border-b-[3px] sm:px-0 sm:text-[13px] xl:h-[72px] " +
                  (active ? "border-brand-600 bg-brand-50 text-brand-700 sm:bg-transparent" : "border-transparent text-slate-600 hover:text-brand-700")}>
                <Icon size={17} />{label}
              </Link>;
            })}
          </nav>
          {user && <div className="flex items-center gap-3">
            <button className="order-last p-1.5 sm:hidden" aria-label="Navigation" aria-expanded={menu} aria-controls="main-nav"
              onClick={() => setMenu(!menu)}>{menu ? <X size={22}/> : <Menu size={22}/>}</button>
            <NotificationBell />
            <details className="relative" ref={help} key={location.pathname}
              onKeyDown={e => { if (e.key === "Escape") e.currentTarget.open = false; }}>
              <summary aria-label="Where do I start?" title="Where do I start?" className="flex cursor-pointer list-none rounded-full p-2 text-slate-500 hover:bg-slate-100">
                <CircleHelp size={20} />
              </summary>
              <div className="card absolute -right-24 top-12 z-40 max-h-[70vh] w-[min(88vw,360px)] overflow-y-auto p-3 shadow-xl">
                <h2 className="p-2 font-bold">Where do I start?</h2>
                {navItems.map(item => <Link key={item.to} to={item.to} onClick={() => { if (help.current) help.current.open = false; }}
                  className="block rounded-xl p-2 text-sm hover:bg-brand-50">
                  <strong className="text-brand-700">{item.label} →</strong>
                  <span className="block text-xs leading-relaxed text-slate-600">{tasks[item.to] || (user.role === "admin"
                    ? "Check submitted stories before building the annual issue."
                    : "Send a story to the newsletter team and track feedback.")}</span>
                </Link>)}
              </div>
            </details>
            <button
              type="button"
              onClick={openAvatarModal}
              title="Choose your avatar"
              aria-label="Choose your avatar"
              className="flex items-center gap-2 rounded-full p-0.5 pr-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Avatar name={user.full_name} src={user.avatar_url} size={32} />
              <span className="hidden max-w-[100px] truncate lg:inline">
                {user.full_name.split(" ")[0]}
              </span>
            </button>
            <button onClick={handleLogout} title="Sign out" aria-label="Sign out"
              className="flex items-center gap-1.5 border-l border-slate-200 py-1 pl-3 text-xs font-semibold text-slate-600 hover:text-brand-700">
              <LogOut size={17}/><span className="hidden sm:inline">Sign out</span>
            </button>
          </div>}
        </div>
      </header>
      <main key={location.pathname} className="page-enter mx-auto max-w-[1520px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">{children}</main>

      {avatarOpen && user && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-modal-title"
          onClick={() => !avatarSaving && setAvatarOpen(false)}
        >
          <div
            className="anim-scale-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="avatar-modal-title" className="text-base font-bold text-slate-900">
                  Choose your avatar
                </h2>
                <p className="text-xs text-slate-500">
                  Shown across the Campus Feed, directories, and dashboards.
                </p>
              </div>
              <button
                type="button"
                disabled={avatarSaving}
                onClick={() => setAvatarOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="flex items-center gap-4 rounded-xl bg-slate-50 p-3.5">
                <Avatar name={user.full_name} src={avatarPreview || avatarDraft} size={64} />
                <div>
                  <div className="text-sm font-bold text-slate-900">{user.full_name}</div>
                  <div className="text-xs capitalize text-slate-500">
                    {user.role} • {avatarFile ? "New photo selected" : isUploadedPhoto(avatarDraft) ? "Uploaded photo" : avatarDraft ? "Custom avatar selected" : "Auto-assigned avatar"}
                  </div>
                </div>
              </div>

              <label className="block text-sm font-semibold">
                Choose a photo (PNG, JPEG or WebP)
                <input type="file" disabled={avatarSaving} accept="image/png,image/jpeg,image/webp"
                  className="mt-2 block w-full text-sm" onChange={e => {
                    setAvatarFile(e.target.files?.[0] || null);
                    e.target.value = "";
                  }} />
              </label>
              {avatarFile ? <button className="btn-secondary" disabled={avatarSaving}
                onClick={() => setAvatarFile(null)}>Discard selected photo</button> : isUploadedPhoto(avatarDraft) ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center">
                  <p className="text-xs text-slate-600">
                    You already have an uploaded profile photo. Remove it if you want to switch to an illustrated avatar.
                  </p>
                  <button
                    type="button"
                    onClick={() => setAvatarDraft(null)}
                    className="btn-secondary mt-3 !py-1.5 text-xs"
                  >
                    Remove uploaded photo
                  </button>
                </div>
              ) : (
                <AvatarPicker
                  value={avatarDraft}
                  onChange={setAvatarDraft}
                  title="Pick an avatar"
                />
              )}

              {avatarError && (
                <p role="alert" className="text-xs font-medium text-rose-700">
                  {avatarError}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
              <button
                type="button"
                disabled={avatarSaving}
                onClick={() => setAvatarOpen(false)}
                className="btn-secondary !py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={avatarSaving}
                onClick={saveHeaderAvatar}
                className="btn-primary !py-1.5 text-xs"
              >
                {avatarSaving ? "Saving..." : "Save avatar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
