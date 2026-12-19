import {
  Award,
  CheckCircle2,
  FlaskConical,
  GitBranch,
  Newspaper,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { Pagination } from "../components/Pagination";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

export type Catalog = Record<string, { group: string; layout: string; fields: string[] }>;
type Draft = {
  id?: string; version?: number; academic_year: string; section: string;
  credit: string; title: string; body: string; details: Record<string, string>; evidence: string;
};
type Entry = Draft & {
  id: string; version: number; department: string; status: string; feedback: string;
};
type Dashboard = { catalog: Catalog; entries: { entry: Entry; author: string }[] };

const GROUP_STYLES: Record<
  string,
  { icon: typeof Users; desc: string; placeholder: string; badge: string; image: string }
> = {
  "Open Source & GSoC": {
    icon: GitBranch,
    desc: "GSoC, Outreachy, open-source PRs & maintainer roles.",
    placeholder: "e.g. Selected for Google Summer of Code 2026 with...",
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    image: "/assets/campus-print.png",
  },
  "Startups & Innovation": {
    icon: Rocket,
    desc: "Student startups, patents, incubation & industry collabs.",
    placeholder: "e.g. Founded a campus SaaS startup / filed a patent for...",
    badge: "bg-amber-50 text-amber-700 ring-amber-200/80",
    image: "/assets/startups-print.png",
  },
  "Research & Publications": {
    icon: FlaskConical,
    desc: "Papers, M.Tech/PhD theses, grants, labs & conferences.",
    placeholder: "e.g. Published in IEEE/MDPI... Our methodology and findings...",
    badge: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
    image: "/assets/research-print.png",
  },
  "Awards & Academics": {
    icon: Award,
    desc: "Hackathons, scholarships, fellowships, honours & certs.",
    placeholder: "e.g. Won 1st place at Smart India Hackathon for...",
    badge: "bg-rose-50 text-rose-700 ring-rose-200/80",
    image: "/assets/campus-print.png",
  },
  "Events & Campus Life": {
    icon: Users,
    desc: "Clubs, fests, workshops, sports, NSS & student council.",
    placeholder: "e.g. On 12 March, our robotics club hosted a workshop...",
    badge: "bg-teal-50 text-teal-700 ring-teal-200/80",
    image: "/assets/clubs-print.png",
  },
};

const HIDDEN_GROUPS = new Set(["Editorial", "Portfolio"]);
const states = ["submitted", "approved", "returned", "draft"];
const STATUS_STYLES: Record<string, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-300/70",
  submitted: "bg-amber-50 text-amber-800 ring-amber-300/70",
  approved: "bg-emerald-50 text-emerald-700 ring-emerald-300/70",
  returned: "bg-rose-50 text-rose-700 ring-rose-300/70",
};

const blank = (section: string, year = "2026-27"): Draft => ({
  section, academic_year: year, title: "", credit: "", details: {}, body: "", evidence: "",
});

export function ContributionsPage() {
  const admin = useAuth().user?.role === "admin";
  const [data, setData] = useState<Dashboard>({ catalog: {}, entries: [] });
  const [activeGroup, setActiveGroup] = useState<string>("all");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState(admin ? "submitted" : "");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try { setData(await apiRequest<Dashboard>("/submissions")); }
    catch (err) { setError((err as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [activeGroup, status, search]);

  // Dynamically derive contributor categories from catalog in canonical order
  const groups = useMemo(() => {
    const present = new Set(
      Object.values(data.catalog)
        .map((meta) => meta.group)
        .filter((g) => !HIDDEN_GROUPS.has(g))
    );
    const ordered = Object.keys(GROUP_STYLES).filter((g) => present.has(g));
    const extras = [...present].filter((g) => !ordered.includes(g));
    return [...ordered, ...extras];
  }, [data.catalog]);

  const sectionsByGroup = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const [name, meta] of Object.entries(data.catalog)) {
      if (HIDDEN_GROUPS.has(meta.group)) continue;
      map[meta.group] = [...(map[meta.group] || []), name];
    }
    return map;
  }, [data.catalog]);

  const draftGroup = draft ? data.catalog[draft.section]?.group || "" : "";
  const draftSections = draftGroup ? sectionsByGroup[draftGroup] || [draft?.section || ""] : [];

  const rows = data.entries.filter(({ entry }) => {
    if (admin || activeGroup === "all") return true;
    return data.catalog[entry.section]?.group === activeGroup;
  });

  const visible = rows.filter(
    ({ entry, author }) =>
      (!status || entry.status === status) &&
      [author, entry.department, entry.academic_year, entry.section, entry.title, entry.credit]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );
  const pageItems = visible.slice((page - 1) * pageSize, page * pageSize);

  const startDraft = (groupName: string) => {
    const first = (sectionsByGroup[groupName] || [])[0];
    if (!first) return;
    setNotice("");
    setError("");
    setDraft(blank(first));
  };

  const save = async (path: string, method: string, payload: object, message: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(path, { method, body: JSON.stringify(payload) });
      setNotice(message);
      setDraft(null);
      if (!admin) { setStatus(""); setSearch(""); }
      setNotes({});
      await load();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <Layout>
      {/* Header with Illustrated Background */}
      <section className="mb-5 flex overflow-hidden rounded-2xl bg-slate-900 text-white shadow-sm">
        <div className="flex flex-1 flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-300">
              <Newspaper className="h-3.5 w-3.5" />
              Annual Department Newsletter
            </div>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              {admin ? "Submission Review" : "Newsletter Contributions"}
            </h1>
            <p className="mt-1 max-w-xl text-sm text-slate-200">
              {admin
                ? "Review submitted stories. Approve entries for the annual edition, or return with feedback."
                : "Pick the category that fits your story, save a draft anytime, and submit for editorial review."}
            </p>
          </div>
          {admin && (
            <Link className="btn-primary !bg-white !text-slate-900 hover:!bg-teal-50" to="/admin/newsletters">
              <Newspaper className="h-4 w-4" />
              Newsletter Editions
            </Link>
          )}
        </div>
        <img
          alt=""
          className="hidden w-1/3 max-w-xs object-cover md:block"
          src={GROUP_STYLES[activeGroup]?.image || "/assets/clubs-print.png"}
        />
      </section>

      {/* Segregated Category Cards (each card owns its own + Submit button) */}
      {!admin && !draft && groups.length > 0 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {groups.map((groupName) => {
            const style = GROUP_STYLES[groupName] || {
              icon: Newspaper,
              desc: "Submit stories for this section.",
              placeholder: "Write your story...",
              badge: "bg-slate-100 text-slate-700 ring-slate-200",
            };
            const Icon = style.icon;
            const selected = activeGroup === groupName;
            const count = data.entries.filter(
              ({ entry }) => data.catalog[entry.section]?.group === groupName
            ).length;

            return (
              <div
                key={groupName}
                onClick={() => setActiveGroup(selected ? "all" : groupName)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveGroup(selected ? "all" : groupName);
                  }
                }}
                className={
                  "flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-4 transition " +
                  (selected
                    ? "border-brand-600 ring-1 ring-brand-500 shadow-sm"
                    : "border-slate-200 hover:border-brand-300 hover:shadow-sm")
                }
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${style.badge}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {count}
                    </span>
                  </div>
                  <h2 className="mt-3 text-sm font-bold text-slate-900">{groupName}</h2>
                  <p className="mt-1 text-xs leading-snug text-slate-500">{style.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    startDraft(groupName);
                  }}
                  aria-label={`Submit ${groupName}`}
                  className="btn-primary mt-4 w-full !rounded-xl !py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Submit
                </button>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </p>
      )}

      {/* Submission Editor Form */}
      {draft && (
        <form
          className="card mx-auto max-w-3xl space-y-5 p-6 text-sm"
          onSubmit={(e) => {
            e.preventDefault();
            const submit = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "submit";
            if (submit && (!draft.credit.trim() || !draft.body.trim())) {
              setError("Add credit and a story before submitting.");
              return;
            }
            save(
              draft.id ? `/submissions/${draft.id}` : "/submissions",
              draft.id ? "PUT" : "POST",
              { ...draft, id: undefined, status: submit ? "submitted" : "draft" },
              submit ? "Sent for editorial review." : "Draft saved."
            );
          }}
        >
          <div className="border-b border-slate-100 pb-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
              {draftGroup}
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">
              Submit to {draft.section}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Save a draft anytime. To submit for review, fill in{" "}
              <b>{data.catalog[draft.section]?.fields[0]}</b> and write your story clearly for print.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block font-medium text-slate-700">
              Section
              <select
                className="input-field mt-1"
                value={draft.section}
                onChange={(e) => {
                  if (
                    Object.values(draft.details).some(Boolean) &&
                    !window.confirm(
                      "Changing section clears the extra fields for this section. Keep the headline, credit and story and continue?"
                    )
                  )
                    return;
                  setDraft({ ...draft, section: e.target.value, details: {} });
                }}
              >
                {draftSections.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="block font-medium text-slate-700">
              Academic year
              <input
                required
                minLength={4}
                maxLength={40}
                className="input-field mt-1"
                value={draft.academic_year}
                onChange={(e) => setDraft({ ...draft, academic_year: e.target.value })}
              />
            </label>
          </div>

          <label className="block font-medium text-slate-700">
            Headline
            <input
              required
              maxLength={200}
              placeholder="Give your story a clear, publication-ready title"
              className="input-field mt-1"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            {(data.catalog[draft.section]?.fields || []).map((field, index) => (
              <label key={field} className="block font-medium text-slate-700">
                {field}
                <input
                  className="input-field mt-1"
                  maxLength={index ? 120 : 220}
                  value={index ? draft.details[field] || "" : draft.credit}
                  onChange={(e) =>
                    setDraft(
                      index
                        ? { ...draft, details: { ...draft.details, [field]: e.target.value } }
                        : { ...draft, credit: e.target.value }
                    )
                  }
                />
              </label>
            ))}
          </div>

          <label className="block font-medium text-slate-700">
            Story
            <textarea
              className="input-field mt-1"
              rows={6}
              maxLength={8000}
              placeholder={GROUP_STYLES[draftGroup]?.placeholder || "Write your story..."}
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            />
          </label>

          <label className="block font-medium text-slate-700">
            Evidence link for the reviewer (optional)
            <input
              className="input-field mt-1"
              placeholder="https://… paper, GSoC project, repo, or event report"
              type="url"
              maxLength={500}
              value={draft.evidence}
              onChange={(e) => setDraft({ ...draft, evidence: e.target.value })}
            />
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              className="btn-secondary mr-auto"
              type="button"
              disabled={busy}
              onClick={() => { setDraft(null); setError(""); }}
            >
              Cancel
            </button>
            <button className="btn-secondary" disabled={busy} value="draft">
              Save draft
            </button>
            <button className="btn-primary" disabled={busy} value="submit">
              <Send className="h-4 w-4" />
              Submit for review
            </button>
          </div>
        </form>
      )}

      {/* Submissions List */}
      {!draft && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {!admin && activeGroup !== "all" && (
              <button
                type="button"
                onClick={() => setActiveGroup("all")}
                className="rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                {activeGroup} ×
              </button>
            )}
            <div className="flex flex-wrap gap-1.5">
              {["", ...states.filter((s) => !admin || s !== "draft")].map((s) => {
                const count = rows.filter(({ entry }) => !s || entry.status === s).length;
                const active = status === s;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatus(s)}
                    className={
                      "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition " +
                      (active
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50")
                    }
                  >
                    {s || "All"} ({count})
                  </button>
                );
              })}
            </div>
            <div className="relative ml-auto min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input-field !py-1.5 !pl-9 text-xs"
                placeholder="Search title, author, year…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="btn-secondary !py-1.5 text-xs" onClick={load}>
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>

          {!visible.length ? (
            <div className="card p-10 text-center text-sm text-slate-600">
              {search || status || activeGroup !== "all"
                ? "No stories match these filters."
                : admin
                  ? "There are no submissions yet."
                  : "No submissions yet. Click “Submit” on any category card above to share your first story."}
              {(search || status || activeGroup !== "all") && (
                <button
                  className="ml-2 font-semibold text-brand-700 underline"
                  onClick={() => { setActiveGroup("all"); setStatus(""); setSearch(""); }}
                >
                  Show all
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid items-start gap-4 lg:grid-cols-2">
                {pageItems.map(({ entry, author }) => (
                  <article key={entry.id} className="card min-w-0 space-y-3 break-words p-5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-brand-700">
                        {entry.section} · {entry.academic_year}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${STATUS_STYLES[entry.status] || STATUS_STYLES.draft
                          }`}
                      >
                        {entry.status}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-slate-900">{entry.title}</h2>
                    <p className="font-medium text-slate-800">{entry.credit}</p>
                    <p className="text-xs text-slate-500">
                      Submitted by {author} · {entry.department}
                    </p>
                    {Object.entries(entry.details).map(([label, value]) => (
                      <p key={label} className="text-xs text-slate-700">
                        <b>{label}</b> · {value}
                      </p>
                    ))}
                    <p className="max-h-72 overflow-y-auto whitespace-pre-line leading-relaxed text-slate-700">
                      {entry.body}
                    </p>
                    {entry.evidence && (
                      <a
                        href={entry.evidence}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block break-all text-xs font-medium text-brand-700 underline"
                      >
                        {entry.evidence}
                      </a>
                    )}
                    {entry.feedback && (
                      <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                        <b>Editor feedback:</b> {entry.feedback}
                      </p>
                    )}
                    {!admin && ["draft", "returned"].includes(entry.status) && (
                      <button
                        className="btn-secondary !py-1.5 text-xs"
                        onClick={() => {
                          const { id, version, section, academic_year, credit, title, body, details, evidence } = entry;
                          setDraft({ id, version, section, academic_year, credit, title, body, details, evidence });
                          setError("");
                          setNotice("");
                        }}
                      >
                        Edit contribution
                      </button>
                    )}
                    {admin && ["approved", "submitted"].includes(entry.status) && (
                      <div className="space-y-2 border-t border-slate-100 pt-3">
                        <label className="block text-xs font-semibold text-slate-700">
                          Feedback for the author
                          <textarea
                            placeholder="Feedback required when returning"
                            maxLength={1200}
                            className="input-field mt-1"
                            value={notes[entry.id] || ""}
                            onChange={(e) => setNotes({ ...notes, [entry.id]: e.target.value })}
                          />
                        </label>
                        <div className="flex gap-2">
                          {(entry.status === "submitted" ? ["approved", "returned"] : ["returned"]).map((choice) => (
                            <button
                              key={choice}
                              disabled={busy || (choice === "returned" && !notes[entry.id]?.trim())}
                              className={choice === "approved" ? "btn-primary !py-1.5 text-xs" : "btn-secondary !py-1.5 text-xs"}
                              onClick={() =>
                                save(
                                  `/submissions/${entry.id}/review`,
                                  "PATCH",
                                  { status: choice, feedback: notes[entry.id] || "", version: entry.version },
                                  choice === "approved" ? "Available for annual review." : "Returned for revision."
                                )
                              }
                            >
                              {choice === "approved" ? "Approve" : "Return for changes"}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                ))}
              </div>
              <Pagination
                page={page}
                pageSize={pageSize}
                totalItems={visible.length}
                onPageChange={(next) => { setPage(next); window.scrollTo(0, 0); }}
                className="mt-5"
              />
            </>
          )}
        </>
      )}
    </Layout>
  );
}
