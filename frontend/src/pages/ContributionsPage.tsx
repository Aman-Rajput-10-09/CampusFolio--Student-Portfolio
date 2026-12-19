import {
  CheckCircle2,
  ClipboardCheck,
  FileEdit,
  FlaskConical,
  Megaphone,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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

const GROUP_META: Record<
  string,
  {
    label: string;
    shortDesc: string;
    bannerDesc: string;
    storyPlaceholder: string;
    formTitle: string;
    image: string;
    icon: typeof Users;
  }
> = {
  "Club Coordinator": {
    label: "Events & Campus Life",
    shortDesc: "Clubs, fests, hackathons, workshops, sports & community activities",
    bannerDesc:
      "Share club events, competitions, workshops, cultural moments, and community outreach. Credit every student and organizer who made it happen.",
    storyPlaceholder:
      "e.g. On 12 March, our coding club hosted a hands-on workshop with 90 participants. Teams built...",
    formTitle: "Write an event or campus life story",
    image: "/assets/clubs-print.png",
    icon: Users,
  },
  "Research Scholar": {
    label: "Research, Tech & Milestones",
    shortDesc: "Papers, GSoC, open source, startups, patents, grants & thesis work",
    bannerDesc:
      "Highlight research publications, GSoC & open source, startups, patents, fellowships, and major technical milestones. Include mentors and collaborators.",
    storyPlaceholder:
      "e.g. Our team built / researched... Key outcomes included... The work was recognized / accepted at...",
    formTitle: "Write a research, tech or milestone story",
    image: "/assets/research-print.png",
    icon: FlaskConical,
  },
};

const groups = ["Club Coordinator", "Research Scholar"];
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
  const [group, setGroup] = useState(groups[0]);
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
  useEffect(() => { setPage(1); }, [group, status, search]);

  const sections = Object.keys(data.catalog).filter((name) => data.catalog[name].group === group);
  const meta = GROUP_META[group] || GROUP_META[groups[0]];
  const rows = data.entries.filter(({ entry }) => admin || sections.includes(entry.section));
  const visible = rows.filter(
    ({ entry, author }) =>
      (!status || entry.status === status) &&
      [author, entry.department, entry.academic_year, entry.section, entry.title, entry.credit]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );
  const pageItems = visible.slice((page - 1) * pageSize, page * pageSize);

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
      {/* Hero Banner */}
      <section className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#133b3b] to-brand-900 text-white shadow-sm">
        <div className="flex items-stretch justify-between gap-6">
          <div className="flex-1 p-6">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">
              <Newspaper className="h-3.5 w-3.5" />
              {admin ? "Editorial Review Desk" : "Annual Newsletter Submissions"}
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {admin ? "Submission Review" : "Contribute to the Newsletter"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-200">
              {admin
                ? "Review submitted stories from students and faculty. Approve accurate entries to make them available when building the annual edition, or return them with clear feedback."
                : "Submit standout events, hackathons, GSoC & open-source milestones, research papers, startups, or community work to be featured in the department's annual newsletter."}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {admin ? (
                <Link className="btn-primary !bg-white !text-slate-900 hover:!bg-teal-50" to="/admin/newsletters">
                  <Newspaper className="h-4 w-4" />
                  Open Newsletter Editions
                </Link>
              ) : (
                !draft && (
                  <button
                    className="btn-primary !bg-white !text-slate-900 hover:!bg-teal-50"
                    disabled={!sections.length}
                    onClick={() => { setNotice(""); setDraft(blank(sections[0])); }}
                  >
                    <Plus className="h-4 w-4" />
                    New contribution
                  </button>
                )
              )}
            </div>
          </div>
          {!admin && (
            <img
              alt=""
              className="hidden w-1/3 max-w-sm object-cover opacity-90 md:block"
              src={meta.image}
            />
          )}
        </div>
      </section>

      {/* Non-admin Onboarding & Category Picker */}
      {!admin && !draft && (
        <>
          {/* 3-Step How It Works */}
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            {[
              {
                step: "1",
                icon: Sparkles,
                title: "Choose the right category",
                desc: "Pick Events & Campus Life for club activities, or Research, Tech & Milestones for GSoC, papers, patents & startups.",
              },
              {
                step: "2",
                icon: FileEdit,
                title: "Write story & add proof",
                desc: "Save a draft anytime. When ready, include credits, key details, and an optional verification link.",
              },
              {
                step: "3",
                icon: ClipboardCheck,
                title: "Editorial review & print",
                desc: "Editors review your entry, send feedback if tweaks are needed, and feature approved stories in the newsletter.",
              },
            ].map(({ step, icon: Icon, title, desc }) => (
              <div key={step} className="card flex items-start gap-3 p-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-xs font-bold text-brand-700 ring-1 ring-brand-200/70">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-xs font-bold text-slate-900">
                    {step}. {title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Category Cards */}
          <div className="mb-5 grid gap-3 md:grid-cols-2">
            {groups.map((key) => {
              const info = GROUP_META[key];
              const Icon = info.icon;
              const active = group === key;
              const groupSections = Object.keys(data.catalog).filter(
                (name) => data.catalog[name].group === key
              );
              return (
                <button
                  key={key}
                  type="button"
                  disabled={!!draft}
                  aria-pressed={active}
                  onClick={() => {
                    setGroup(key);
                    setStatus("");
                    setSearch("");
                    setNotice("");
                  }}
                  className={
                    "flex flex-col items-start rounded-2xl border p-4 text-left transition " +
                    (active
                      ? "border-brand-600 bg-brand-50/60 shadow-sm ring-1 ring-brand-500"
                      : "border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50/70")
                  }
                >
                  <div className="flex w-full items-center gap-3">
                    <span
                      className={
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " +
                        (active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")
                      }
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-slate-900">{info.label}</span>
                      <span className="block text-xs text-slate-600">{info.shortDesc}</span>
                    </div>
                  </div>
                  {groupSections.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {groupSections.slice(0, 6).map((sec) => (
                        <span
                          key={sec}
                          className={
                            "rounded-full px-2 py-0.5 text-[10px] font-medium " +
                            (active
                              ? "bg-white text-brand-700 ring-1 ring-brand-200"
                              : "bg-slate-100 text-slate-600")
                          }
                        >
                          {sec}
                        </span>
                      ))}
                      {groupSections.length > 6 && (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
                          +{groupSections.length - 6} more
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </>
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
              <Megaphone className="h-3.5 w-3.5" />
              {meta.label}
            </span>
            <h2 className="mt-2 text-lg font-bold text-slate-900">{meta.formTitle}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Pick the exact section below. You can save a draft anytime. To submit for review, include{" "}
              <b>{data.catalog[draft.section].fields[0]}</b> and your story written cleanly for print.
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
                {sections.map((name) => (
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
            {data.catalog[draft.section].fields.map((field, index) => (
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
              placeholder={meta.storyPlaceholder}
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
            />
          </label>

          <label className="block font-medium text-slate-700">
            Evidence link for the reviewer (optional)
            <input
              className="input-field mt-1"
              placeholder="https://… event report, paper, GitHub PR or announcement"
              type="url"
              maxLength={500}
              value={draft.evidence}
              onChange={(e) => setDraft({ ...draft, evidence: e.target.value })}
            />
          </label>

          <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            Your profile department determines which newsletter edition receives this story. Submitted entries stay locked until an editor returns them for changes.
          </p>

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

      {/* List View */}
      {!draft && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-sm">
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
                        ? "bg-brand-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200")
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
                placeholder="Search name, department, year…"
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
              {search || status
                ? "No stories match these filters."
                : admin
                  ? "There are no submissions yet."
                  : `No stories in ${meta.label} yet. Click “New contribution” above to share your first story!`}
              {(search || status) && (
                <button
                  className="ml-2 font-semibold text-brand-700 underline"
                  onClick={() => { setStatus(""); setSearch(""); }}
                >
                  Show all stories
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
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${
                          STATUS_STYLES[entry.status] || STATUS_STYLES.draft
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
