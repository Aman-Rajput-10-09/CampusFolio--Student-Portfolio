import {
  Archive,
  Copy,
  FilePlus2,
  FolderOpen,
  Newspaper,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SectionLibrary } from "../components/SectionLibrary";
import type { Catalog } from "./ContributionsPage";
import { Layout } from "../components/Layout";
import { Pagination } from "../components/Pagination";
import { ApiError, apiRequest, getStoredToken } from "../lib/api";
import type { StudioEdition, StudioEditionSummary } from "../types/studio";

type Story = {
  details?: Record<string, string>;
  key: string; title: string; credit: string; body: string;
  requires_approval?: boolean;
  suggested?: boolean;
  shared_link?: boolean;
  signals?: string[];
  links?: Record<string, string>;
};
type Coverage = {
  catalog?: Catalog;
  approved_count?: number;
  version: string;
  topics: string[];
  students: number;
  faculty: number;
  missing_cgpa: number;
  skipped_projects: number;
  data_scope?: "all" | "this_year" | "custom";
  date_from?: string | null;
  date_to?: string | null;
  sections: Record<string, Story[]>;
};
type Contribution = { details?: Record<string, string>; photo?: string; section: string; title: string; credit: string; body: string };

const STATUS_BADGE: Record<string, string> = {
  draft: "bg-amber-50 text-amber-800 ring-amber-600/20",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  archived: "bg-slate-100 text-slate-600 ring-slate-500/20",
};

export function NewsletterEditionsPage() {
  const navigate = useNavigate();
  const [editions, setEditions] = useState<StudioEditionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 9;
  const [showAnnualModal, setShowAnnualModal] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  // Create modal state
  const [title, setTitle] = useState("I.T. Annual Newsletter 2026–27");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [department, setDepartment] = useState("Information Technology");
  const [themeKey, setThemeKey] = useState("campus");
  const [places, setPlaces] = useState(3);
  const [dataScope, setDataScope] = useState<"this_year" | "all" | "custom">("this_year");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [coverage, setCoverage] = useState<Coverage | null>(null);
  const [step, setStep] = useState(1);
  const builder = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!showAnnualModal || !builder.current) return;
    if (!builder.current.showModal) builder.current.open = true;
    else if (!builder.current.open) builder.current.showModal();
    heading.current?.focus();
  }, [showAnnualModal, step]);
  const [reviewing, setReviewing] = useState(false);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [showAll, setShowAll] = useState<string[]>([]);
  const [approved, setApproved] = useState<string[]>([]);
  const [featured, setFeatured] = useState<string[]>([]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [omitted, setOmitted] = useState<string[]>([]);
  const [extras, setExtras] = useState<Contribution[]>([]);

  function toggle(keys: string[], key: string) {
    return keys.includes(key) ? keys.filter(k => k !== key) : [...keys, key];
  }

  const counts: Record<string, number> = {};
  if (coverage?.students) counts["Cohort in numbers"] = 1;
  for (const [section, items] of Object.entries(coverage?.sections || {})) {
    for (const item of items) {
      const name = assignments[item.key] || section;
      if (excluded.includes(item.key) || ((item.requires_approval || name === "Internships") && !approved.includes(item.key))) continue;
      counts[name] = (counts[name] || 0) + 1;
    }
  }
  for (const entry of extras) {
    if (entry.title.trim() && entry.body.trim() && entry.credit.trim())
      counts[entry.section] = (counts[entry.section] || 0) + 1;
  }

  const incomplete = extras.findIndex(entry => !omitted.includes(entry.section) &&
    (!entry.title.trim() || !entry.credit.trim() || !entry.body.trim() || entry.section.trim().length < 2));
  const includedSections = Object.entries(counts).filter(([name]) => !omitted.includes(name));
  const addStory = (section: string) => {
    setOmitted(omitted.filter(name => name !== section));
    setExtras([...extras, { section, title: "", credit: "", body: "" }]);
    requestAnimationFrame(() => document.getElementById(`story-${extras.length}`)?.scrollIntoView?.({ block: "center" }));
  };

  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEditions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<StudioEditionSummary[]>("/admin/studio/editions");
      setEditions(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEditions();
  }, [loadEditions]);

  const filtered = useMemo(() => {
    return editions.filter((ed) => {
      if (statusFilter && ed.status !== statusFilter) return false;
      if (search.trim()) {
        const needle = search.trim().toLowerCase();
        return (
          ed.title.toLowerCase().includes(needle) ||
          ed.academic_year.toLowerCase().includes(needle) ||
          (ed.department || "").toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [editions, search, statusFilter]);

  const handleCreateBlank = async () => {
    setCreating(true);
    setError(null);
    try {
      const created = await apiRequest<StudioEdition>("/admin/studio/editions", {
        method: "POST",
        body: JSON.stringify({
          title: "Untitled Newsletter",
          academic_year: "2026-27",
          department: "Information Technology",
          theme_key: "uiet_dark",
          mode: "blank",
        }),
      });
      navigate(`/admin/newsletters/studio/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create edition.");
    } finally {
      setCreating(false);
    }
  };

  const handleCreateAnnual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating || reviewing || uploading) return;
    setError(null);
    if (step > 1 && (incomplete >= 0 || !includedSections.length)) return;
    if (step < 3 && coverage) {
      setStep(step + 1);
      return;
    }
    if (!coverage) {
      setReviewing(true);
      setError(null);
      try {
        const query = new URLSearchParams({
          department,
          academic_year: academicYear,
          academic_places: String(places),
          data_scope: dataScope,
        });
        if (dataScope === "custom" && dateFrom) query.set("date_from", dateFrom);
        if (dataScope === "custom" && dateTo) query.set("date_to", dateTo);
        setCoverage(await apiRequest<Coverage>(`/admin/studio/coverage?${query}`));
        setStep(2);
        setShowAll([]);
        setApproved([]);
        setFeatured([]);
        setAssignments({});
        setExcluded([]);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Could not load profiles.");
      } finally {
        setReviewing(false);
      }
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await apiRequest<StudioEdition>("/admin/studio/editions", {
        method: "POST",
        body: JSON.stringify({
          title,
          academic_year: academicYear,
          department,
          theme_key: themeKey,
          mode: "prompt",
          academic_places: places,
          reviewed_version: coverage.version,
          approved,
          omitted_sections: omitted,
          contributions: extras.filter(entry => !omitted.includes(entry.section)),
          assignments,
          featured,
          excluded,
          data_scope: dataScope,
          date_from: dataScope === "custom" && dateFrom ? dateFrom : null,
          date_to: dataScope === "custom" && dateTo ? dateTo : null,
        }),
      });
      navigate(`/admin/newsletters/studio/${created.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) { setCoverage(null); setStep(1); }
      setError(err instanceof ApiError ? err.message : "Draft generation failed.");
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    const dup = await apiRequest<StudioEdition>(`/admin/studio/editions/${id}/duplicate`, {
      method: "POST",
    });
    await loadEditions();
    navigate(`/admin/newsletters/studio/${dup.id}`);
  };

  const handleArchive = async (id: string) => {
    await apiRequest(`/admin/studio/editions/${id}/archive`, { method: "POST" });
    await loadEditions();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/admin/newsletters/${id}`, { method: "DELETE" });
    await loadEditions();
  };

  return (
    <Layout>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-600/20">
            <Newspaper className="h-3.5 w-3.5" /> Newsletter Design Studio
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Newsletter Editions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Choose <b>Build annual issue</b> for a guided draft from profiles and approved stories.
            Choose <b>New Blank Edition</b> to design your own pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={creating}
            onClick={handleCreateBlank}
            className="btn-secondary"
          >
            <FilePlus2 className="h-4 w-4" />
            New Blank Edition
          </button>
          <button
            type="button"
            onClick={() => { setError(null); setShowAnnualModal(true); }}
            className="btn-primary !px-5 shadow"
          >
            <Wand2 className="h-4 w-4" />
            Build annual issue
          </button>
        </div>
      </div>

      {error && !showAnnualModal && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Filter bar */}
      <div className="card mb-6 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search editions by title, year, or department..."
            className="input-field !pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field !w-auto"
        >
          <option value="">All Statuses</option>
          <option value="draft">Drafts</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="card p-12 text-center text-sm text-slate-500">Loading editions...</div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center justify-center p-16 text-center">
          <Sparkles className="h-10 w-10 text-brand-500" />
          <h2 className="mt-4 text-lg font-bold text-slate-900">No newsletter editions yet</h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Click <strong>Build annual issue</strong> to build a complete UIET-style publication, or
            start with a blank A4 canvas.
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.slice((page - 1) * pageSize, page * pageSize).map((ed) => (
            <div
              key={ed.id}
              className="card flex flex-col justify-between overflow-hidden transition hover:shadow-md"
            >
              <div className="bg-slate-900 px-5 py-6 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                    {ed.academic_year}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ring-1 ring-inset ${
                      STATUS_BADGE[ed.status] || STATUS_BADGE.draft
                    }`}
                  >
                    {ed.status}
                  </span>
                </div>
                <h3 className="mt-3 line-clamp-2 text-lg font-bold leading-snug">{ed.title}</h3>
                <p className="mt-1 text-xs text-slate-300">
                  {ed.department || "Whole College"} • {ed.page_count} page
                  {ed.page_count === 1 ? "" : "s"} • v{ed.doc_version}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white px-4 py-3">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/newsletters/studio/${ed.id}`)}
                  className="btn-primary !px-3.5 !py-1.5 text-xs"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  Open Studio
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(ed.id)}
                    title="Duplicate edition"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  {ed.status !== "archived" && (
                    <button
                      type="button"
                      onClick={() => handleArchive(ed.id)}
                      title="Archive edition"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(ed.id)}
                    title="Delete edition"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={(next) => { setPage(next); window.scrollTo(0, 0); }}
            className="mt-5"
          />
        </>
      )}

      {/* Annual issue builder */}
      {showAnnualModal && (
        <dialog ref={builder} aria-labelledby="annual-heading"
          onCancel={e => { e.preventDefault(); if (!creating && !reviewing && !uploading) setShowAnnualModal(false); }}
          className="m-auto w-[95vw] max-w-3xl rounded-2xl bg-white text-slate-900 shadow-2xl backdrop:bg-slate-900/60">
          <form onSubmit={handleCreateAnnual} className="flex max-h-[92dvh] flex-col">
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Annual issue · Step {step} of 3</p>
                <h2 id="annual-heading" ref={heading} tabIndex={-1} className="text-lg font-bold outline-none">
                  {["Set up your issue", "Choose sections and stories", "Check your draft plan"][step - 1]}
                </h2>
              </div>
              <button type="button" disabled={creating || reviewing || uploading}
                onClick={() => setShowAnnualModal(false)} className="btn-secondary">Close</button>
            </div>
            <div key={step} className="min-h-0 space-y-4 overflow-y-auto p-5">
            {step === 1 && <>
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Which data should this newsletter include?
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                {[
                  {
                    value: "this_year" as const,
                    label: "This academic year",
                    desc: `Only ${academicYear || "current year"} records`,
                  },
                  {
                    value: "all" as const,
                    label: "All data",
                    desc: "Include older & current records",
                  },
                  {
                    value: "custom" as const,
                    label: "Custom date range",
                    desc: "Choose start and end dates",
                  },
                ].map((opt) => {
                  const active = dataScope === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={reviewing || creating}
                      onClick={() => { setDataScope(opt.value); setCoverage(null); }}
                      aria-pressed={active}
                      className={
                        "rounded-lg border px-3 py-2 text-left transition " +
                        (active
                          ? "border-brand-600 bg-white shadow-sm ring-1 ring-brand-500"
                          : "border-slate-200 bg-white/70 hover:border-brand-300")
                      }
                    >
                      <span className="block text-xs font-bold text-slate-900">{opt.label}</span>
                      <span className="block text-[11px] text-slate-500">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
              {dataScope === "custom" && (
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="annual-date-from" className="mb-1 block text-xs font-medium text-slate-700">
                      From date
                    </label>
                    <input
                      id="annual-date-from"
                      type="date"
                      value={dateFrom}
                      disabled={reviewing || creating}
                      onChange={(e) => { setDateFrom(e.target.value); setCoverage(null); }}
                      className="input-field !py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="annual-date-to" className="mb-1 block text-xs font-medium text-slate-700">
                      To date
                    </label>
                    <input
                      id="annual-date-to"
                      type="date"
                      value={dateTo}
                      disabled={reviewing || creating}
                      onChange={(e) => { setDateTo(e.target.value); setCoverage(null); }}
                      className="input-field !py-1.5 text-xs"
                    />
                  </div>
                </div>
              )}
            </div>
            <p className="text-sm text-slate-600">Use the department name and academic year from submissions. Next you’ll see matching stories and active profiles. You can choose what to include.</p>
            {coverage && <p className="rounded-lg bg-amber-50 p-3 text-sm">Changing department, year or honours places starts a new review. Check any stories you added yourself before continuing.</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="annual-title" className="mb-1 block text-xs font-medium text-slate-700">Title</label>
                <input
                  required
                  id="annual-title" value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="annual-academicYear" className="mb-1 block text-xs font-medium text-slate-700">
                  Academic Year
                </label>
                <input
                  required
                  id="annual-academicYear" value={academicYear}
                  disabled={reviewing || creating}
                  onChange={(e) => { setAcademicYear(e.target.value); setCoverage(null); }}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="annual-department" className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                <input
                  required
                  id="annual-department" value={department}
                  disabled={reviewing || creating}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    setCoverage(null);
                    setAssignments({});
                    setFeatured([]);
                    setExcluded([]);
                  }}
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="annual-themeKey" className="mb-1 block text-xs font-medium text-slate-700">Theme</label>
                <select
                  id="annual-themeKey" value={themeKey}
                  onChange={(e) => setThemeKey(e.target.value)}
                  className="input-field"
                >
                  <option value="campus">Campus Print (Illustrated)</option>
                  <option value="uiet_dark">UIET Dark (Charcoal &amp; Cyan)</option>
                  <option value="editorial_navy">Editorial Navy &amp; Gold</option>
                  <option value="modern_slate">Modern Slate &amp; Indigo</option>
                  <option value="classic_forest">Classic Forest &amp; Gold</option>
                  <option value="clean_ivory">Clean Ivory Magazine</option>
                </select>
              </div>
              <div>
                <label htmlFor="annual-places" className="mb-1 block text-xs font-medium text-slate-700">
                  Academic honours per programme and year
                </label>
                <select className="input-field" disabled={reviewing || creating} id="annual-places" value={places}
                  onChange={e => { setPlaces(Number(e.target.value)); setCoverage(null); }}>
                  {[0, 1, 3, 5, 10].map(n => <option key={n} value={n}>{n || "Skip honours"}</option>)}
                </select>
              </div>
            </div>

            {themeKey === "campus" && <img src="/assets/campus-print.png" className="h-32 w-full rounded-xl object-cover" alt="Illustrated campus cover preview" />}
            <p className="text-sm text-slate-600">
              For example, 3 recognises the top three students by CGPA in each group, including ties. This only affects academic honours.
            </p>
            </>}
            {step === 2 && coverage && (
              <div className="space-y-3">
                <div className="rounded-xl bg-slate-900 p-4 text-sm text-white">
                  <p>{department} · {academicYear} · {coverage.date_from && coverage.date_to ? `${coverage.date_from} to ${coverage.date_to}` : coverage.date_from ? `From ${coverage.date_from}` : coverage.date_to ? `Up to ${coverage.date_to}` : "All dates"}</p>
                  <strong>{coverage.students} students · {coverage.faculty} faculty</strong>
                  <p className="mt-1 text-xs text-slate-300">
                    {coverage.approved_count || 0} approved submissions · {coverage.skipped_projects} projects skipped for missing or invalid links · {approved.length} approved entries · {featured.length} leads
                  </p>
                </div>
                <p className="text-sm text-slate-700">Choose sections here, then open the lists below to check dates and select entries. Portfolio records can span several academic years.</p>
                {coverage.catalog && <SectionLibrary catalog={coverage.catalog} counts={counts} omitted={omitted}
                  onChange={setOmitted} onAdd={addStory} />}
                <div className="rounded-lg bg-amber-50 p-3 text-sm text-slate-800">
                  <strong>Projects and internships start unchecked.</strong>
                  <p className="mt-1">We suggest up to five linked projects and three documented internships,
                    one per student in each shortlist. Suggestions reflect available evidence.
                    Check the work, authorship and dates before approving. Links are not tested for availability.</p>
                </div>
                <p className="text-xs text-slate-600">
                  “Print in” moves an entry to another section. A lead story appears first in its section.
                  Omissions affect individual entries only. Charts reflect the full cohort.
                </p>
                {Object.entries(coverage.sections).sort(([a], [b]) =>
                  Number(["Project showcase", "Internships"].includes(b)) -
                  Number(["Project showcase", "Internships"].includes(a))
                ).map(([section, items]) => (
                  <details key={section} className="rounded-lg border border-slate-200 p-3 text-sm">
                    <summary className="cursor-pointer font-semibold">{section} · {items.length}
                      {omitted.includes(section) && <span className="ml-2 text-xs text-slate-500">Section off</span>}
                      {items.some(i => i.requires_approval) && (
                        <span className="ml-2 text-xs text-brand-700">
                          {items.filter(i => i.suggested).length} suggested · {items.filter(i => approved.includes(i.key)).length} approved
                        </span>
                      )}
                    </summary>
                    {items.some(i => i.requires_approval && !i.suggested) && (
                      <button type="button" className="mt-2 text-xs font-semibold text-brand-700 underline"
                        onClick={() => setShowAll(toggle(showAll, section))}>
                        {showAll.includes(section) ? "Show shortlist and approvals" : "Review all eligible entries"}
                      </button>
                    )}
                    <div className="max-h-72 divide-y overflow-y-auto">
                      {items.map(item => {
                        if (item.requires_approval && !item.suggested && !approved.includes(item.key)
                            && !showAll.includes(section)) return null;
                        const gated = item.requires_approval || assignments[item.key] === "Internships";
                        const included = gated ? approved.includes(item.key) : !excluded.includes(item.key);
                        return (
                        <div key={item.key} className="space-y-1 py-3">
                          {item.suggested && <p className="text-xs font-bold uppercase text-emerald-700">Suggested for review</p>}
                          {item.shared_link && <p className="text-xs font-semibold text-amber-800">Shared link · Check team credits or duplicate claims</p>}
                          {item.key.startsWith("submission:") && <span className="block text-xs text-emerald-700">Approved submission</span>}
                          <strong>{item.title}</strong>
                          {Object.entries(item.details || {}).map(([field, value]) =>
                            <p className="text-xs" key={field}>{field} · {value}</p>)}
                          <p>{item.credit}</p>
                          <p className="whitespace-pre-wrap break-words text-xs text-slate-600">{item.body}</p>
                          {item.requires_approval && (
                            <div className="space-y-1 rounded bg-slate-50 p-2 text-xs">
                              <p>{item.signals?.join(" · ") || "No supporting details provided"}</p>
                              {Object.entries(item.links || {}).map(([label, href]) => (
                                <a key={label} className="block break-all text-brand-700 underline"
                                  href={href} target="_blank" rel="noopener noreferrer">{label} · {href}</a>
                              ))}
                            </div>
                          )}
                          {item.key.startsWith("achievement:") && (
                            <label className="block text-xs">Print in
                              <select value={assignments[item.key] || section}
                                className="ml-2 rounded border bg-white p-1"
                                onChange={e => {
                                  setAssignments({ ...assignments, [item.key]: e.target.value });
                                  setApproved(approved.filter(k => k !== item.key));
                                  setExcluded(excluded.filter(k => k !== item.key));
                                  setFeatured(featured.filter(k => k !== item.key));
                                }}>
                                {coverage.topics.map(name => <option key={name}>{name}</option>)}
                              </select>
                            </label>
                          )}
                          <div className="flex gap-4 text-xs">
                            {gated ? (
                              <label><input type="checkbox" checked={included}
                                onChange={() => {
                                  setApproved(toggle(approved, item.key));
                                  setFeatured(featured.filter(k => k !== item.key));
                                }} /> Approve for this issue</label>
                            ) : (
                              <label><input type="checkbox" checked={!included}
                                onChange={() => {
                                  setExcluded(toggle(excluded, item.key));
                                  setFeatured(featured.filter(k => k !== item.key));
                                }} /> Omit entry</label>
                            )}
                            {/^(achievement|project|submission):/.test(item.key) && (
                              <label><input type="checkbox" disabled={!included}
                                checked={featured.includes(item.key)}
                                onChange={() => setFeatured(toggle(featured, item.key))} /> Lead story</label>
                            )}
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </details>
                ))}
                <h3 className="font-semibold">Department contributions</h3>
                <datalist id="editorial-sections">
                  {Object.entries(coverage.catalog || {}).filter(([, item]) => item.fields.length)
                    .map(([name]) => <option key={name} value={name} />)}
                </datalist>
                <p className="text-xs text-slate-600">Add a startup profile, M.Tech thesis, doctoral defence, club report or any approved department story. Include the team, supervisor or society in the credit.</p>
                {extras.map((entry, index) => {
                  const fields = coverage.catalog?.[entry.section]?.fields || [];
                  const change = (field: string, value: string) =>
                    setExtras(extras.map((row, i) => i === index ? { ...row, [field]: value,
                      details: field === "section" ? {} : row.details } : row));
                  return (
                    <fieldset tabIndex={-1} id={`story-${index}`} key={index} className="space-y-2 rounded-xl bg-slate-50 p-3">
                      <label className="block text-xs">Section · Choose or type a new title
                        <input required list="editorial-sections" maxLength={28} minLength={2}
                          aria-label="Contribution section" className="input-field" value={entry.section}
                          onChange={e => change("section", e.target.value)} />
                      </label>
                      {omitted.includes(entry.section) && <p className="text-xs text-amber-800">
                        This section is off. <button type="button" className="underline"
                          onClick={() => setOmitted(omitted.filter(s => s !== entry.section))}>Include it</button></p>}
                      <label className="block text-xs">Publication photo (optional, up to 10 MB)
                        <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading}
                          className="mt-2 block w-full" onChange={async e => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const data = new FormData();
                            data.append("file", file);
                            setUploading(true);
                            setError(null);
                            try {
                              const res = await fetch(`${import.meta.env.VITE_API_URL || "/api/v1"}/admin/media`, {
                                method: "POST", body: data, headers: { Authorization: `Bearer ${getStoredToken()}` },
                              });
                              if (!res.ok) throw new Error();
                              const asset = await res.json();
                              setExtras(rows => rows.map((row, i) => i === index ? { ...row, photo: asset.url } : row));
                            } catch {
                              setError("Upload failed. Choose a PNG, JPEG or WebP under 10 MB.");
                            } finally { setUploading(false); }
                          }} />
                      </label>
                      {entry.photo && <div className="flex items-center gap-3">
                        <img className="h-20 rounded" src={entry.photo} alt="Contribution preview" />
                        <button type="button" onClick={() => setExtras(rows => rows.map((row, i) =>
                          i === index ? { ...row, photo: undefined } : row))}>Remove photo</button>
                      </div>}
                      <label className="block text-xs">Headline (required)<input required={!omitted.includes(entry.section)} pattern=".*\S.*" maxLength={200} className="input-field" placeholder="Headline"
                        value={entry.title} onChange={e => change("title", e.target.value)} /></label>
                      <label className="block text-xs">{fields[0] || "Name, source or date"} (required)<input required={!omitted.includes(entry.section)} pattern=".*\S.*" maxLength={220} className="input-field" placeholder={fields[0] || "Name, source or date"}
                        value={entry.credit} onChange={e => change("credit", e.target.value)} /></label>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {fields.slice(1).map(name => <label key={name} className="text-xs">{name}
                          <input maxLength={120} className="input-field" value={entry.details?.[name] || ""}
                            onChange={e => setExtras(extras.map((row, i) => i === index
                              ? { ...row, details: { ...row.details, [name]: e.target.value } } : row))} />
                        </label>)}
                      </div>
                      <label className="block text-xs">Story for print (required)<textarea required={!omitted.includes(entry.section)} maxLength={10000} className="input-field" placeholder="Approved text" rows={4}
                        value={entry.body} onChange={e => change("body", e.target.value)} /></label>
                      <button type="button" disabled={uploading} className="text-sm text-red-700"
                        onClick={() => setExtras(extras.filter((_, i) => i !== index))}>Remove contribution</button>
                    </fieldset>
                  );
                })}
                <button type="button" className="btn-secondary" onClick={() => addStory("Editorial")}>
                  + Add contribution
                </button>
              </div>
            )}
            {step === 3 && <>
              <div className="rounded-xl bg-slate-900 p-4 text-white">
                <h3 className="break-words text-lg font-bold">{title}</h3>
                <p className="text-sm">{department} · {academicYear}</p>
              </div>
              <h3 className="font-semibold">{includedSections.length} sections with content</h3>
              <ul className="grid gap-2 text-sm sm:grid-cols-2">
                {includedSections.map(([name, count]) => <li key={name} className="flex justify-between gap-3 rounded-lg bg-slate-50 p-3">
                  {name}<b className="text-brand-700">{count}</b>
                </li>)}
              </ul>
              <p className="text-sm">Numbers show entries per section. Empty and switched-off sections are left out.</p>
              <p className="rounded-lg bg-brand-50 p-3 text-sm">This creates an editable draft. In Studio you can change pages, preview the issue and download a PDF before publishing.</p>
            </>}
            </div>
            <div className="space-y-2 border-t px-5 py-3">
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <p role="status" className="text-xs text-slate-600">
                {creating ? "Keep this window open while we build your pages." :
                  step === 2 && incomplete >= 0 ? <button type="button" className="font-semibold text-brand-700 underline"
                    onClick={() => document.getElementById("story-" + incomplete)?.focus()}>
                    Finish or remove story {incomplete + 1} · {extras[incomplete].section || "Untitled"}
                  </button> :
                  step === 2 ? (includedSections.length ? includedSections.length + " sections ready · Changes stay here until you leave this page." : "Enable a section with entries or add a story to continue.") :
                  "Create your draft before leaving this page to save your work."}
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                {step > 1 && <button type="button" disabled={creating || uploading} className="btn-secondary"
                  onClick={() => { setStep(step - 1); setError(null); }}>Back</button>}
                <button type="submit" disabled={creating || reviewing || uploading || (step > 1 && (incomplete >= 0 || !includedSections.length))} className="btn-primary">
                  <Sparkles className="h-4 w-4" />
                  {reviewing ? "Checking profiles…" : creating ? "Building pages…" : step === 3 ? "Create & Open Studio" : step === 2 ? "Review draft plan" : "Review coverage"}
                </button>
              </div>
            </div>
          </form>
        </dialog>
      )}
    </Layout>
  );
}
