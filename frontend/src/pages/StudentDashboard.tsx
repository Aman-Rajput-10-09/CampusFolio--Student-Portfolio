import { ArrowUpRight, Award, Briefcase, Camera, Check, Code2, GraduationCap, ImagePlus, Pencil, Plus, Share2, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { AvatarPicker } from "../components/AvatarPicker";
import { isUploadedPhoto } from "../lib/avatars";
import { Layout } from "../components/Layout";
import { ApiError, apiRequest, getStoredToken } from "../lib/api";
import { BATCH_OPTIONS, formatBatch } from "../lib/batch";
import type { Achievement, Project, StudentPortfolio } from "../types";

type Editor = "profile" | "project" | "achievement" | "internship";
const titles = { profile: "Edit profile", project: "Add project", achievement: "Add achievement", internship: "Add internship" };
const splitList = (value: string) => value.split(",").map(item => item.trim()).filter(Boolean);
const message = (error: unknown) => error instanceof ApiError ? error.message : "Could not save changes. Check your connection and try again.";

async function upload(path: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  const token = getStoredToken();
  const response = await fetch((import.meta.env.VITE_API_URL || "/api/v1") + "/students/me/" + path, {
    method: "POST", headers: token ? { Authorization: "Bearer " + token } : {}, body: form,
  });
  if (!response.ok) throw new Error("Upload failed");
  return response.json();
}

function External({ url, children }: { url?: string | null; children: string }) {
  return url && /^https?:\/\//i.test(url) ? <a href={url} target="_blank" rel="noopener noreferrer"
    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
    {children} <ArrowUpRight size={15}/>
  </a> : null;
}

function Tags({ values }: { values: string[] }) {
  return <ul className="flex flex-wrap gap-2">{values.map((value, i) =>
    <li className="max-w-full rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700" key={i}>{value}</li>)}</ul>;
}

function ProfileFields({
  profile,
  onPhoto,
  selectedAvatar,
  onSelectAvatar,
}: {
  profile: StudentPortfolio;
  onPhoto: (file: File | undefined) => void;
  selectedAvatar: string | null | undefined;
  onSelectAvatar: (url: string | null) => void;
}) {
  const [preview, setPreview] = useState("");
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const displaySrc = preview || (selectedAvatar !== undefined ? selectedAvatar : profile.avatar_url);
  const hasUploadedPhoto = Boolean(preview) || isUploadedPhoto(selectedAvatar !== undefined ? selectedAvatar : profile.avatar_url);
  return <>
    <div className="space-y-4 rounded-xl bg-brand-50/70 p-4">
      <div className="flex items-center gap-4">
        <Avatar name={profile.full_name} src={displaySrc} size={72} />
        <div>
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-brand-700 focus-within:underline">
            <Camera size={17} />{hasUploadedPhoto ? "Change photo" : "Choose photo"}
            <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e => {
              const file = e.target.files?.[0];
              if (file) { onPhoto(file); setPreview(URL.createObjectURL(file)); }
            }} />
          </label>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {hasUploadedPhoto
              ? "Your uploaded photo is active."
              : "Upload a photo or pick one of the illustrated avatars below."}
          </p>
          {hasUploadedPhoto && (
            <button
              type="button"
              onClick={() => {
                if (preview) { URL.revokeObjectURL(preview); setPreview(""); }
                onPhoto(undefined);
                onSelectAvatar(null);
              }}
              className="mt-1.5 text-xs font-semibold text-slate-600 hover:text-rose-700"
            >
              Remove photo
            </button>
          )}
        </div>
      </div>
      {!hasUploadedPhoto && (
        <AvatarPicker
          compact
          value={selectedAvatar !== undefined ? selectedAvatar : profile.avatar_url}
          onChange={url => {
            onPhoto(undefined);
            onSelectAvatar(url);
          }}
        />
      )}
    </div>
    <label className="block">Headline<input name="headline" defaultValue={profile.headline} className="input-field" maxLength={200} placeholder="Robotics student and open-source contributor" /></label>
    <label className="block">Bio<textarea name="bio" defaultValue={profile.bio} rows={3} className="input-field" maxLength={3000} placeholder="What interests you? What are you building?" /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>Department<input required minLength={2} maxLength={120} name="department" className="input-field" defaultValue={profile.department} /></label>
      <label>Programme<select name="programme" className="input-field" defaultValue={profile.programme || ""}>
        <option value="">Unspecified</option>
        {["B.E.", "B.Tech", "M.E.", "M.Tech", "PhD", "Other"].map(p => <option key={p}>{p}</option>)}
      </select></label>
      <label>Batch<select name="batch" defaultValue={profile.batch || "2023-27"} className="input-field">
        {BATCH_OPTIONS.map(b => <option value={b} key={b}>{b}</option>)}
      </select></label>
      <label>CGPA out of 10<input name="cgpa" type="number" step="0.01" min="0" max="10" className="input-field" defaultValue={profile.cgpa ?? ""} /></label>
    </div>
    <label className="block">Skills, separated by commas<input name="skills" className="input-field" defaultValue={profile.skills.join(", ")} placeholder="Python, React, PostgreSQL" /></label>
    <label className="block">Experience and research<textarea name="summary" rows={3} maxLength={4000} className="input-field" defaultValue={profile.resume_summary} /></label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label>GitHub URL<input type="url" name="github" defaultValue={profile.github_url || ""} className="input-field" placeholder="https://github.com/…" /></label>
      <label>LinkedIn URL<input type="url" name="linkedin" defaultValue={profile.linkedin_url || ""} className="input-field" placeholder="https://linkedin.com/in/…" /></label>
      <label className="sm:col-span-2">Portfolio / Personal Website<input type="url" name="website" defaultValue={profile.portfolio_url || ""} className="input-field" placeholder="https://yourwebsite.com" /></label>
    </div>
  </>;
}

function EntryFields({ mode }: { mode: Exclude<Editor, "profile"> }) {
  const [category, setCategory] = useState(mode === "internship" ? "internship" : "award");
  const project = mode === "project";
  return <>
    <label className="block">{project ? "Project name" : category === "internship" ? "Internship role" : "Achievement"} (required)
      <input required minLength={2} maxLength={200} name="title" className="input-field" />
    </label>
    {project ? <>
      <label className="block">Tools and languages<input name="stack" className="input-field" placeholder="Python, React, PostgreSQL" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Source code link<input type="url" name="repo" className="input-field" placeholder="https://github.com/…" /></label>
        <label>Working demo link<input type="url" name="live" className="input-field" placeholder="https://…" /></label>
      </div>
      <p className="text-xs text-slate-600">Include a public code or demo link for newsletter consideration.</p>
    </> : <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label>Category<select className="input-field" name="category" value={category} onChange={e => setCategory(e.target.value)}>
                  <option value="startup">Startup / incubation</option>
                  <option value="masters">Master’s thesis or milestone</option>
                  <option value="doctoral">Doctoral milestone</option>
                  <option value="club">Club or society activity</option>
                  <option value="workshop">Workshop or seminar</option>
                  <option value="fellowship">Scholarship or fellowship</option>
                  <option value="open_source">Open source / GSoC</option>
                  <option value="patent">Patent</option>
                  <option value="research">Research</option>
                  <option value="outreach">Community outreach</option>
                  <option value="sports">Sports</option>
                  <option value="arts">Arts and culture</option>
                  <option value="internship">Internship</option>
                  <option value="hackathon">Hackathon</option>
                  <option value="certification">Certification</option>
                  <option value="publication">Publication</option>
                  <option value="award">Award</option>
        </select></label>
        <label>Month<input type="month" name="month" className="input-field" /></label>
      </div>
      <label className="block">{category === "internship" ? "Employer" : "Organisation or mentor"}
        <input name="issuer" maxLength={150} className="input-field" /></label>
    </>}
    <label className="block">Your role and results<textarea rows={4} name="description" className="input-field" maxLength={project ? 3000 : 2000}
      placeholder="What did you do and what changed as a result?" /></label>
    <p className="rounded-xl bg-brand-50 p-3 text-sm leading-relaxed text-brand-900">Save to your portfolio or share with everyone signed in on campus. {project ? "Shared posts include your links." : "Certificate images stay off the feed."}</p>
  </>;
}

function EditorDialog({ mode, profile, close, saved }: {
  mode: Editor; profile: StudentPortfolio; close: () => void;
  saved: (notice: string, updated?: StudentPortfolio) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<File>();
  const [selectedAvatar, setSelectedAvatar] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    const el = dialog.current!;
    if (!el.showModal) el.open = true;
    else if (!el.open) el.showModal();
    return () => el.close?.();
  }, []);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const fields = new FormData(e.currentTarget);
    const read = (name: string) => String(fields.get(name) ?? "").trim();
    const shared = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "share";
    setError("");
    setBusy(true);
    try {
      if (mode === "profile") {
        const updated = await apiRequest<StudentPortfolio>("/students/me/portfolio", {
          method: "PUT", body: JSON.stringify({
            programme: read("programme") || null, department: read("department"),
            batch: read("batch") || null, cgpa: read("cgpa") ? Number(read("cgpa")) : null,
            headline: read("headline"), bio: read("bio"), skills: splitList(read("skills")),
            github_url: read("github") || null, linkedin_url: read("linkedin") || null,
            portfolio_url: read("website") || null,
            resume_summary: read("summary"),
            ...(selectedAvatar !== undefined && !photo ? { avatar_url: selectedAvatar } : {}),
          }),
        });
        if (photo) {
          try { saved("Profile and photo saved.", await upload("avatar", photo)); }
          catch { saved("Profile saved. Photo upload failed. Edit your profile to retry with a PNG, JPEG or WebP.", updated); }
        } else saved("Profile saved.", updated);
      } else {
        const project = mode === "project";
        const details = project ? {
          tech_stack: splitList(read("stack")), repo_url: read("repo") || null, live_url: read("live") || null,
        } : { category: read("category"), issuer: read("issuer"), achieved_on: read("month") || null };
        await apiRequest("/students/me/" + (project ? "projects" : "achievements"), {
          method: "POST", body: JSON.stringify({ title: read("title"), description: read("description"), share_on_feed: shared, ...details }),
        });
        const name = project ? "Project" : read("category") === "internship" ? "Internship" : "Achievement";
        saved(name + (shared ? " saved and shared on Campus Feed." : " added to your portfolio."));
      }
    } catch (err) { setError(message(err)); setBusy(false); }
  };
  return <dialog ref={dialog} aria-labelledby="editor-title" className="portfolio-dialog"
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <form onSubmit={submit} className="flex max-h-[90dvh] flex-col overflow-hidden">
      <header className="flex shrink-0 items-center justify-between border-b bg-white px-6 py-4">
        <h2 className="text-xl font-bold" id="editor-title">{titles[mode]}</h2>
        <button type="button" disabled={busy} onClick={close} aria-label="Close" className="p-1"><X size={20}/></button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <fieldset disabled={busy} className="min-w-0 space-y-4 border-0 p-0 pb-4">
          {mode === "profile" ? <ProfileFields profile={profile} onPhoto={setPhoto} selectedAvatar={selectedAvatar} onSelectAvatar={setSelectedAvatar} /> : <EntryFields mode={mode} />}
        </fieldset>
      </div>
      {error && <p role="alert" className="shrink-0 bg-white px-6 pb-3 text-sm text-rose-700">{error}</p>}
      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-white p-4">
        <button type="button" disabled={busy} className="mr-auto px-2 text-sm font-medium" onClick={close}>Cancel</button>
        {busy ? <span role="status">Saving…</span> : mode === "profile" ?
          <button className="btn-primary"><Check size={16}/>Save changes</button> : <>
            <button className="btn-secondary" value="save">Save {mode}</button>
            <button className="btn-primary" value="share"><Share2 size={16}/>Save &amp; share on Campus Feed</button>
          </>}
      </footer>
    </form>
  </dialog>;
}

function Entry({ item, refresh }: { item: Project | Achievement; refresh: () => Promise<void> }) {
  const [managing, setManaging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const project = "tech_stack" in item;
  const Icon = project ? Code2 : item.category === "internship" ? Briefcase : Award;
  const path = (project ? "projects/" : "achievements/") + item.id;
  const act = async (task: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try { await task(); await refresh(); setManaging(false); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  };
  return <article className="space-y-3 break-words py-5 text-sm">
    <header className="flex items-start gap-3">
      <span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Icon size={19}/></span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold">{item.title}</h3>
        <p className="mt-1 text-xs text-slate-500">{!project && <span className="capitalize">{[item.category.replace(/_/g, " "), item.issuer, item.achieved_on].filter(Boolean).join(" · ")} · </span>}
          {item.shared_at ? "Shared on Campus Feed" : "Portfolio only"}</p>
      </div>
      <button className="text-xs font-semibold text-brand-700" aria-expanded={managing} onClick={() => setManaging(!managing)}>{managing ? "Done" : "Manage"}</button>
    </header>
    {item.description && <p className="whitespace-pre-wrap leading-relaxed text-slate-600">{item.description}</p>}
    {project ? <>
      <Tags values={item.tech_stack}/>
      <div className="flex flex-wrap gap-4 empty:hidden">
        <External url={item.live_url}>Live demo</External><External url={item.repo_url}>Source code</External>
      </div>
    </> : item.image_url && <img src={item.image_url} alt={item.title} className="max-h-52 rounded-lg object-contain"/>}
    {managing && <fieldset disabled={busy} className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4 text-xs font-semibold">
      <button className="text-brand-700" onClick={() => act(() => apiRequest("/campus/sharing/" + path, {
        method: "PUT", body: JSON.stringify({ share_on_feed: !item.shared_at }),
      }))}>{item.shared_at ? "Remove from Campus Feed" : "Share on Campus Feed"}</button>
      {!project && <label className="inline-flex cursor-pointer items-center gap-1 text-brand-700 focus-within:underline">
        <ImagePlus size={16}/>{item.image_url ? "Replace certificate" : "Upload certificate"}
        <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e => {
          const file = e.target.files?.[0];
          if (file) void act(() => upload(path + "/image", file));
        }}/>
      </label>}
      <button className="ml-auto flex items-center gap-1 text-rose-700" onClick={() => {
        if (window.confirm("Delete “" + item.title + "” from your portfolio and Campus Feed?")) {
          void act(() => apiRequest("/students/me/" + path, { method: "DELETE" }));
        }
      }}><Trash2 size={14}/>Delete</button>
      <p className="w-full font-normal text-slate-600">{item.shared_at ? "Removing the post keeps your portfolio entry." : "Shared entries are visible to everyone signed in on campus."}</p>
    </fieldset>}
    {error && <p role="alert" className="text-rose-700">{error}</p>}
  </article>;
}

export function StudentDashboard() {
  const [profile, setProfile] = useState<StudentPortfolio>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<Editor>();
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const refresh = useCallback(async () => {
    setError("");
    try { setProfile(await apiRequest<StudentPortfolio>("/students/me/portfolio")); }
    catch { setError("Could not load your latest portfolio."); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (hash === "#share" || hash === "#project") setEditor("project");
    if (hash === "#achievement") setEditor("achievement");
    if (hash === "#internship") setEditor("internship");
  }, [hash]);
  const close = (cancelled = false) => {
    setEditor(undefined);
    if (cancelled && hash && state?.fromFeed) { navigate(-1); return; }
    if (hash) navigate("/student", { replace: true });
  };
  const p = profile;
  return <Layout>
    <div className="mx-auto max-w-5xl space-y-5">
      {error && <p role="alert" className="text-rose-700">{error} <button className="underline" onClick={refresh}>Retry</button></p>}
      {notice && <p role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-900">
        {notice} {notice.includes("Campus Feed") && <Link className="underline" to="/campus">View feed</Link>}
        <button aria-label="Dismiss" className="ml-auto" onClick={() => setNotice("")}><X size={16}/></button>
      </p>}
      {!p && !error && <p role="status">Loading portfolio…</p>}
      {p && <>
        <section className="card overflow-hidden">
          <div className="campus-cover h-32 sm:h-44" />
          <div className="px-5 pb-6 sm:px-8">
            <div className="flex items-end justify-between gap-3">
              <div className="-mt-14 rounded-full bg-white p-1.5"><Avatar name={p.full_name} src={p.avatar_url} size={110} /></div>
              <button className="btn-secondary" onClick={() => setEditor("profile")}><Pencil size={15}/>Edit profile</button>
            </div>
            <h1 className="mt-3 break-words text-3xl font-extrabold">{p.full_name}</h1>
            {p.headline && <p className="mt-1 break-words text-base text-slate-700">{p.headline}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-2"><GraduationCap size={18}/>{[p.programme, p.department, formatBatch(p.batch, p.year_of_study)].filter(Boolean).join(" · ")}</span>
              <External url={p.github_url}>GitHub</External><External url={p.linkedin_url}>LinkedIn</External>
              <External url={p.portfolio_url}>Website</External>
            </div>
          </div>
        </section>
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-5">
            <section className="card space-y-3 break-words p-6">
              <h2 className="text-xl font-bold">About</h2>
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{p.bio || "Choose Edit profile to introduce yourself, your interests and what you’re working on."}</p>
              {p.resume_summary && <><h3 className="pt-2 font-semibold">Experience and research</h3>
                <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{p.resume_summary}</p></>}
            </section>
            {(["project", "achievement"] as const).map(kind => {
              const projects = kind === "project";
              const items: (Project | Achievement)[] = projects ? p.projects : p.achievements;
              return <section key={kind} className="card px-5 pt-5 sm:px-6">
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{projects ? "Projects" : "Achievements"} <span className="text-base font-medium text-slate-500">{items.length}</span></h2>
                  <button className="flex items-center gap-1 py-2 text-sm font-semibold text-brand-700" onClick={() => setEditor(kind)}><Plus size={17}/>{titles[kind]}</button>
                </header>
                {!items.length && <p className="pb-6 pt-3 text-sm leading-relaxed text-slate-600">{projects ?
                  "Show what you built. Include a live demo or code link so people can explore it." :
                  "Add an internship, paper, club activity, award or other milestone."}</p>}
                <div className="divide-y">{items.map(item => <Entry key={item.id} item={item} refresh={refresh}/>)}</div>
              </section>;
            })}
          </div>
          <aside className="min-w-0 space-y-5">
            <section className="card space-y-4 p-6">
              <h2 className="text-lg font-bold">Skills</h2>
              {p.skills.length ? <Tags values={p.skills}/> : <p className="text-sm text-slate-600">Add skills in Edit profile to help faculty find your work.</p>}
            </section>
            <section className="card space-y-4 p-6">
              <h2 className="text-lg font-bold">Student details</h2>
              <dl className="space-y-4 break-words text-sm">
                {[["Roll number", p.roll_number], ["Email", p.email], ["CGPA", p.cgpa == null ? "Not added" : p.cgpa.toFixed(2) + " / 10"]].map(([title, value]) =>
                  <div key={title}><dt className="text-xs text-slate-500">{title}</dt><dd className="mt-1 font-medium">{value}</dd></div>)}
              </dl>
              <p className="border-t pt-3 text-xs leading-relaxed text-slate-500">These details stay off Campus Feed.</p>
            </section>
          </aside>
        </div>
        {editor && <EditorDialog mode={editor} profile={p} close={() => close(true)} saved={(text, updated) => {
          if (updated) setProfile(updated);
          else void refresh();
          close();
          setNotice(text);
          document.documentElement.scrollTop = 0;
        }} />}
      </>}
    </div>
  </Layout>;
}
