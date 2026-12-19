import { Avatar } from "../components/Avatar";
import { Pagination } from "../components/Pagination";
import { Search, ArrowUpRight, Award, Briefcase, Code2, Megaphone, Plus, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { apiRequest, ApiError } from "../lib/api";

type Post = {
  avatar_url?: string | null; id: string; author_name: string; department: string; title: string; description: string; shared_at: string;
  category: string;
} & ({ kind: "project"; tech_stack: string[]; repo_url?: string; live_url?: string } |
     { kind: "achievement"; issuer: string; achieved_on?: string });

type Notice = {
  id: string; title: string; body: string; author_name: string; designation: string;
  posted_at: string; expires_at: string; can_remove: boolean;
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
function Timestamp({ value }: { value: string }) {
  return <time dateTime={value}>{dateFormat.format(new Date(value))}</time>;
}

// Refetch when the tab becomes visible and cancel obsolete requests on filter changes.
function useCampusData<T>(path: string) {
  const [result, setResult] = useState<{ path: string; data: T }>();
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    const read = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const data = await apiRequest<T>(path, { signal: controller.signal });
        if (!controller.signal.aborted) {
          setResult({ path, data });
          setFailed(false);
        }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally { busy = false; }
    };
    void read();
    const timer = window.setInterval(read, 30000);
    document.addEventListener("visibilitychange", read);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [path, revision]);
  return { data: result?.path === path ? result.data : undefined, failed,
    refresh: () => setRevision(n => n + 1) };
}

function Refresh({ failed, refresh }: { failed: boolean; refresh: () => void }) {
  return <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
    {failed ? <span role="alert" className="text-rose-700">Couldn’t refresh. Check your connection and retry.</span>
      : <span>Updates every 30 seconds · Times shown in your local time</span>}
    <button onClick={refresh} className="inline-flex items-center gap-1 font-semibold text-brand-700">
      <RefreshCw size={14}/> Refresh
    </button>
  </div>;
}

function ProjectLink({ href, children }: { href?: string; children: string }) {
  if (!href || !/^https?:\/\//i.test(href)) return null;
  return <a href={href} target="_blank" rel="noopener noreferrer nofollow"
    className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
    {children} <ArrowUpRight size={15} />
  </a>;
}

const labels: Record<string, string> = {
  open_source: "Open source", masters: "Master’s milestone", doctoral: "Doctoral milestone",
  club: "Club activity", arts: "Arts & culture",
};

function FeedCard({ post }: { post: Post }) {
  const project = post.kind === "project";
  const internship = !project && post.category === "internship";
  const Icon = project ? Code2 : internship ? Briefcase : Award;
  const color = project ? "bg-[#eef3fc] text-[#365a9a]" : internship ? "bg-brand-50 text-brand-700" : "bg-amber-50 text-amber-800";
  const [expanded, setExpanded] = useState(false);
  return <article className="card min-w-0 space-y-4 break-words p-5 text-sm sm:p-6">
    <header className="flex flex-wrap items-center gap-3">
      <Avatar name={post.author_name} src={post.avatar_url}/>
      <div className="min-w-[115px] flex-1">
        <h3 className="text-[15px] font-semibold">{post.author_name}</h3>
        <p className="mt-0.5 text-xs leading-5 text-slate-500">{post.department} · <Timestamp value={post.shared_at} /></p>
      </div>
      <span className={"inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold capitalize " + color}>
        <Icon size={15}/>{labels[post.category] || post.category.replace(/_/g, " ") || "Achievement"}
      </span>
    </header>
    <div>
      <h2 className="text-[21px] font-bold">{post.title}</h2>
      {!project && <p className="mt-1 font-medium text-brand-700">{[post.issuer, post.achieved_on].filter(Boolean).join(" · ")}</p>}
      {post.description && <p className="mt-2 whitespace-pre-wrap text-[15px] leading-6 text-slate-600">
        {post.description.length <= 320 || expanded ? post.description : post.description.slice(0, 320) + "…"}
        {post.description.length > 320 && <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
          className="ml-1 text-sm font-semibold text-brand-700">{expanded ? "Show less" : "Read more"}</button>}
      </p>}
    </div>
    {project && <>
      {!!post.tech_stack.length && <ul className="flex flex-wrap gap-1.5">
        {post.tech_stack.map((tool, i) => <li key={i} className="max-w-full rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{tool}</li>)}
      </ul>}
      <div className="flex flex-wrap gap-5 border-t border-slate-100 pt-4 empty:hidden">
        <ProjectLink href={post.live_url}>Open live demo</ProjectLink>
        <ProjectLink href={post.repo_url}>View source code</ProjectLink>
      </div>
    </>}
  </article>;
}

type Viewer = { avatar_url?: string; department: string };
type TopSkill = { skill: string; count: number };

function TopSkillsCard({ role }: { role: string }) {
  const { data } = useCampusData<TopSkill[]>("/campus/top-skills?limit=8");
  const skills = Array.isArray(data) ? data : [];
  if (!skills.length) return null;
  const maxCount = Math.max(...skills.map((s) => s.count), 1);
  const targetBase = role === "faculty" ? "/faculty" : "/directory";

  return (
    <section className="card p-5">
      <header className="flex items-center gap-2">
        <Sparkles size={17} className="text-brand-600" />
        <h2 className="text-base font-bold">Top Skills</h2>
        <Link to={targetBase} className="ml-auto text-xs font-semibold text-brand-700">
          Explore →
        </Link>
      </header>
      <div className="mt-3.5 space-y-2.5">
        {skills.map(({ skill, count }) => (
          <Link
            key={skill}
            to={`${targetBase}?skill=${encodeURIComponent(skill)}`}
            className="group block space-y-1 rounded-lg p-1 -mx-1 transition hover:bg-brand-50/60"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate font-semibold text-slate-800 group-hover:text-brand-700">
                {skill}
              </span>
              <span className="shrink-0 text-[11px] font-medium text-slate-500">
                {count} {count === 1 ? "student" : "students"}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-600/85 transition-all group-hover:bg-brand-600"
                style={{ width: `${Math.max(10, Math.round((count / maxCount) * 100))}%` }}
              />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function FeedAside({ viewer }: { viewer?: Viewer }) {
  const { user } = useAuth();
  const { data, failed } = useCampusData<Notice[]>("/campus/notices");
  const active = useVisibleNotices(data);
  if (!user) return null;
  const student = user.role === "student";
  return <aside className="min-w-0 space-y-5">
    <section className="card hidden overflow-hidden lg:block">
      <div className="campus-cover h-28"/>
      <div className="px-5 pb-5">
        <div className="-mt-10 mb-2 w-fit rounded-full bg-white p-1"><Avatar name={user.full_name} src={viewer?.avatar_url} size={74}/></div>
        <h2 className="break-words text-xl font-bold">{user.full_name}</h2>
        <p className="mt-1 break-words text-sm text-slate-500"><span className="capitalize">{user.role}</span>{viewer?.department && " · " + viewer.department}</p>
        <Link to={student ? "/student" : "/" + user.role}
          className="mt-5 flex items-center justify-between border-t pt-4 text-sm font-semibold text-brand-700">
          {student ? "My portfolio" : user.role === "faculty" ? "Student directory" : "Manage accounts"} <ArrowUpRight size={17}/>
        </Link>
      </div>
    </section>
    <section className="card p-5">
      <header className="flex items-center gap-2">
        <Megaphone size={19} className="text-brand-600"/><h2 className="text-lg font-bold">Notice Board</h2>
        <Link to="/notices" className="ml-auto text-xs font-semibold text-brand-700">View all →</Link>
      </header>
      {failed ? <p className="mt-3 text-sm">Couldn’t refresh notices.</p> : !data ? <p role="status">Loading…</p> :
        !active.length && <p className="mt-3 text-sm text-slate-500">No active notices.</p>}
      <div className="divide-y divide-slate-100">{active.slice(0, 3).map(item =>
        <Link key={item.id} to={"/notices#" + item.id} className="block space-y-1.5 break-words py-4 last:pb-0 hover:text-brand-700">
          <p className="text-sm font-semibold">{item.title}</p>
          <p className="text-xs text-slate-500">{item.author_name} · {item.designation}</p>
          <p className="text-xs text-slate-500">Expires <Timestamp value={item.expires_at}/></p>
        </Link>)}</div>
    </section>
    <TopSkillsCard role={user.role} />
  </aside>;
}

export function CampusFeed() {
  const { user } = useAuth();
  const [topic, setTopic] = useState("all");
  const [page, setPage] = useState(1);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    if (query === input.trim()) return;
    const id = window.setTimeout(() => { setPage(1); setQuery(input.trim()); }, 250);
    return () => window.clearTimeout(id);
  }, [input, query]);
  const { data, failed, refresh } = useCampusData<{ posts: Post[]; has_more: boolean; viewer?: Viewer }>(
    "/campus/feed?topic=" + topic + "&page=" + page + "&q=" + encodeURIComponent(query));
  const go = (next: number) => { setPage(next); window.scrollTo(0, 0); };
  const reset = () => { setTopic("all"); setPage(1); setInput(""); setQuery(""); };
  return <Layout>
    <div className="mx-auto grid max-w-[1080px] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[30px] font-extrabold">Campus Feed</h1>
          <button type="button" onClick={refresh} title="Updates every 30 seconds" className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <RefreshCw size={15}/>Refresh
          </button>
        </header>
        {user?.role === "student" && <section className="card flex flex-wrap items-center gap-3 p-4">
          <h2 className="mr-auto pl-1 text-base font-bold">Share your work</h2>
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            <Link state={{ fromFeed: true }} to="/student#project" className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-2 py-2.5 sm:px-3 text-white hover:bg-brand-700"><Plus size={15}/>Project</Link>
            <Link state={{ fromFeed: true }} to="/student#internship" className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-2 py-2.5 sm:px-3 text-brand-700"><Briefcase size={15}/>Internship</Link>
            <Link state={{ fromFeed: true }} to="/student#achievement" className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-2.5 sm:px-3 text-amber-800"><Award size={15}/>Achievement</Link>
          </div>
        </section>}
        <div className="flex flex-wrap-reverse items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200">
          <div className="flex max-w-full gap-4 overflow-x-auto sm:gap-6">
            {["all", "projects", "internships", "achievements"].map(key =>
              <button key={key} onClick={() => { setTopic(key); setPage(1); }} aria-pressed={topic === key}
                className="shrink-0 border-b-[3px] border-transparent py-3 text-[13px] font-semibold capitalize text-slate-500 aria-pressed:border-brand-600 aria-pressed:text-brand-700">
                {key}
              </button>)}
          </div>
          <label className="mb-1 flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-slate-500 focus-within:ring-2 focus-within:ring-brand-500 sm:w-52">
            <Search size={16}/><input type="search" maxLength={120} value={input} aria-label="Search campus posts"
              placeholder="Posts or people" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"
              onChange={e => setInput(e.target.value)}/>
          </label>
        </div>
        {failed && <p role="alert">Couldn’t load the latest posts. Try Refresh.</p>}
        {!data && !failed && <p role="status">Loading campus posts…</p>}
        {data && !data.posts.length && <div className="card p-8 text-center text-slate-600">
          No posts here yet. {(query || topic !== "all") && <button className="text-brand-700 underline" onClick={reset}>See all posts</button>}
        </div>}
        {data?.posts.map(post => <FeedCard key={post.kind + post.id} post={post} />)}
        <Pagination
          page={page}
          hasMore={data?.has_more}
          onPageChange={go}
          prevLabel="Newer"
          nextLabel="Older"
        />
      </div>
      <FeedAside viewer={data?.viewer} />
    </div>
  </Layout>;
}

function NoticeComposer({ close, posted }: { close: () => void; posted: () => void }) {
  const [duration, setDuration] = useState("1");
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const days = Number(duration === "custom" ? custom : duration);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await apiRequest("/campus/notices", { method: "POST", body: JSON.stringify({
        title: fields.get("title"), body: fields.get("body"), days,
      }) });
      posted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to post. Check your connection and retry.");
      setBusy(false);
    }
  };
  return <form onSubmit={submit} className="card space-y-4 p-5 text-sm">
    <h2 className="text-lg font-bold">New notice</h2>
    <label className="block">Title<input autoFocus name="title" className="input-field mt-1" required maxLength={160} placeholder="Workshop registration closes Friday" /></label>
    <label className="block">Message<textarea name="body" className="input-field mt-1" rows={5} required maxLength={5000}
      placeholder="Who should attend? Include dates, location and what to do next." /></label>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Keep visible for<select className="input-field mt-1" value={duration} onChange={e => setDuration(e.target.value)}>
        <option value="1">1 day</option><option value="3">3 days</option>
        <option value="7">7 days</option><option value="custom">Custom duration</option>
      </select></label>
      {duration === "custom" && <label>Number of days<input className="input-field mt-1" type="number" min={1} max={3650} step={1}
        required value={custom} onChange={e => setCustom(e.target.value)} /></label>}
    </div>
    <p className="rounded-lg bg-brand-50 p-3 text-slate-700">Everyone signed in can see this notice with your name and designation.
      {Number.isInteger(days) && days >= 1 && days <= 3650 && <> If posted now, it expires on <b><Timestamp value={new Date(Date.now() + days * 86400000).toISOString()} /></b>.</>}
    </p>
    {error && <p role="alert" className="text-rose-700">{error}</p>}
    <div className="flex justify-end gap-3">
      <button type="button" className="btn-secondary" disabled={busy} onClick={close}>Cancel</button>
      <button className="btn-primary" disabled={busy}>{busy ? "Posting…" : "Post notice"}</button>
    </div>
  </form>;
}

function useVisibleNotices(data?: Notice[]) {
  const [now, setNow] = useState(Date.now);
  const visible = (data || []).filter(item => Date.parse(item.expires_at) > now);
  const next = Math.min(...visible.map(item => Date.parse(item.expires_at)));
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(86400000, Math.max(0, next - Date.now())));
    return () => window.clearTimeout(timer);
  }, [next, now]);
  return visible;
}

export function NoticeBoard() {
  const { user } = useAuth();
  const staff = user?.role === "admin" || user?.role === "faculty";
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const noticesPerPage = 6;
  const { data, refresh, failed } = useCampusData<Notice[]>("/campus/notices");
  const visible = useVisibleNotices(data);
  const totalPages = Math.max(1, Math.ceil(visible.length / noticesPerPage));
  const safePage = Math.min(page, totalPages);
  const pageItems = visible.slice((safePage - 1) * noticesPerPage, safePage * noticesPerPage);
  const { hash } = useLocation();
  useEffect(() => {
    if (hash && visible.length) {
      const idx = visible.findIndex(item => item.id === hash.slice(1));
      if (idx >= 0) {
        setPage(Math.floor(idx / noticesPerPage) + 1);
        requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: "center" }));
      }
    }
  }, [hash, visible.length]);
  const remove = async (item: Notice) => {
    if (!window.confirm("Remove this notice for everyone?")) return;
    try {
      await apiRequest("/campus/notices/" + item.id, { method: "DELETE" });
      setMessage("Notice removed.");
      refresh();
    } catch { setMessage("Could not remove this notice. Refresh and try again."); }
  };
  return <Layout>
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-900 p-6 text-white">
        <div><h1 className="flex items-center gap-3 text-2xl font-bold"><Megaphone className="text-amber-300"/>Notice Board</h1>
          <p className="mt-2 text-sm text-slate-300">Current announcements from faculty and campus administrators.</p>
        </div>
        {staff && !writing && <button onClick={() => { setWriting(true); setMessage(""); }} className="btn-primary"><Plus size={16}/>New notice</button>}
      </header>
      {writing && staff && <NoticeComposer close={() => setWriting(false)} posted={() => {
        setWriting(false); setMessage("Notice posted."); refresh();
      }} />}
      {message && <p role="status" className="text-sm font-medium">{message}</p>}
      <Refresh failed={failed} refresh={refresh} />
      {!data && !failed && <p role="status">Loading notices…</p>}
      {data && !visible.length && <div className="card p-8 text-center text-slate-600">No active notices. Expired announcements disappear automatically.</div>}
      {pageItems.map(item => <article id={item.id} key={item.id} className="card scroll-mt-36 break-words p-6 target:ring-2 target:ring-brand-500">
        <h2 className="text-xl font-bold">{item.title}</h2>
        <p className="my-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{item.body}</p>
        <footer className="flex flex-wrap items-end justify-between gap-3 border-t pt-4 text-xs text-slate-600">
          <div>Expires <Timestamp value={item.expires_at} />
            {staff && item.can_remove && <button className="mt-2 block text-rose-700 underline" onClick={() => remove(item)}>Remove notice</button>}
          </div>
          <div className="ml-auto text-right leading-relaxed">
            <strong className="block text-sm text-slate-900">{item.author_name}</strong>
            <div>{item.designation}</div>Posted <Timestamp value={item.posted_at} />
          </div>
        </footer>
      </article>)}
      <Pagination
        page={safePage}
        pageSize={noticesPerPage}
        totalItems={visible.length}
        onPageChange={(next) => { setPage(next); window.scrollTo(0, 0); }}
      />
    </div>
  </Layout>;
}
