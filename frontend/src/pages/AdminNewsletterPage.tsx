import {
  Bot,
  Check,
  Download,
  Newspaper,
  Printer,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Layout } from "../components/Layout";
import {
  NewsletterPreview,
  buildStandaloneNewsletterHtml,
} from "../components/NewsletterPreview";
import { ApiError, apiRequest } from "../lib/api";
import type {
  NewsletterDetail,
  NewsletterOptions,
  NewsletterSummary,
  RagQueryResponse,
} from "../types";

export function AdminNewsletterPage() {
  const [options, setOptions] = useState<NewsletterOptions | null>(null);
  const [archive, setArchive] = useState<NewsletterSummary[]>([]);
  const [activeNewsletter, setActiveNewsletter] = useState<NewsletterDetail | null>(null);

  // Builder state
  const [title, setTitle] = useState("Annual Chronicle 2025–2026");
  const [subtitle, setSubtitle] = useState(
    "Celebrating a year of innovation, research, and remarkable student achievements."
  );
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [scope, setScope] = useState<"college" | "department">("college");
  const [department, setDepartment] = useState("");
  const [theme, setTheme] = useState<"uiet_dark" | "editorial" | "modern" | "classic">("uiet_dark");
  const [editorNote, setEditorNote] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [useCurated, setUseCurated] = useState(false);

  // AI Bot selector state
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<RagQueryResponse | null>(null);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStudio = useCallback(async () => {
    const [optRes, archRes] = await Promise.all([
      apiRequest<NewsletterOptions>("/admin/newsletters/options"),
      apiRequest<NewsletterSummary[]>("/admin/newsletters"),
    ]);
    setOptions(optRes);
    setArchive(archRes);
    if (!department && optRes.departments.length > 0) {
      setDepartment(optRes.departments[0]);
    }
    if (archRes.length > 0 && !activeNewsletter) {
      const detail = await apiRequest<NewsletterDetail>(`/admin/newsletters/${archRes[0].id}`);
      setActiveNewsletter(detail);
    }
  }, [activeNewsletter, department]);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  const visibleStudents = useMemo(() => {
    if (!options) return [];
    if (scope === "department" && department) {
      return options.students.filter((s) => s.department === department);
    }
    return options.students;
  }, [options, scope, department]);

  const toggleStudent = (id: string) => {
    setUseCurated(true);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAiSuggest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;
    setAiLoading(true);
    setError(null);
    try {
      const res = await apiRequest<RagQueryResponse>("/admin/newsletters/suggest", {
        method: "POST",
        body: JSON.stringify({
          query: aiQuery.trim(),
          top_k: 8,
          department: scope === "department" && department ? department : null,
        }),
      });
      setAiResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "AI suggestion failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const addAllSuggested = () => {
    if (!aiResult) return;
    setUseCurated(true);
    setSelectedIds((prev) => {
      const set = new Set(prev);
      aiResult.results.forEach((r) => set.add(r.student_id));
      return Array.from(set);
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGenerating(true);
    try {
      const created = await apiRequest<NewsletterDetail>("/admin/newsletters", {
        method: "POST",
        body: JSON.stringify({
          title,
          subtitle,
          academic_year: academicYear,
          scope,
          department: scope === "department" ? department : null,
          theme,
          editor_note: editorNote,
          selected_student_ids: useCurated && selectedIds.length > 0 ? selectedIds : null,
        }),
      });
      setActiveNewsletter(created);
      const archRes = await apiRequest<NewsletterSummary[]>("/admin/newsletters");
      setArchive(archRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not generate newsletter.");
    } finally {
      setGenerating(false);
    }
  };

  const openSaved = async (id: string) => {
    const detail = await apiRequest<NewsletterDetail>(`/admin/newsletters/${id}`);
    setActiveNewsletter(detail);
  };

  const deleteSaved = async (id: string) => {
    await apiRequest(`/admin/newsletters/${id}`, { method: "DELETE" });
    const archRes = await apiRequest<NewsletterSummary[]>("/admin/newsletters");
    setArchive(archRes);
    if (activeNewsletter?.id === id) {
      setActiveNewsletter(null);
    }
  };

  const handleDownloadHtml = () => {
    if (!activeNewsletter) return;
    const html = buildStandaloneNewsletterHtml(activeNewsletter);
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeNewsletter.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
            <Newspaper className="h-3.5 w-3.5" /> Annual Yearbook &amp; Newsletter Studio
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Create Student Newsletters
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Build whole-college or department-wise annual editions and use the AI bot to hand-pick
            students to spotlight.
          </p>
        </div>

        {activeNewsletter && (
          <div className="flex items-center gap-2">
            <button onClick={handleDownloadHtml} className="btn-secondary">
              <Download className="h-4 w-4" />
              Download HTML
            </button>
            <button onClick={() => window.print()} className="btn-primary">
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Studio Controls */}
        <div className="no-print space-y-6 lg:col-span-5">
          {/* AI Student Picker Bot */}
          <div className="card space-y-3 border-brand-200 bg-gradient-to-br from-indigo-50/60 via-white to-white p-5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">AI Student Selector Bot</h2>
                <p className="text-xs text-slate-500">
                  Ask who to feature (skills, hackathons, projects, CGPA)
                </p>
              </div>
            </div>

            <form onSubmit={handleAiSuggest} className="flex gap-2">
              <input
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="e.g. hackathon winners building AI/RAG projects"
                className="input-field flex-1"
              />
              <button type="submit" disabled={aiLoading} className="btn-primary !px-3.5">
                <Send className="h-4 w-4" />
              </button>
            </form>

            {aiResult && (
              <div className="space-y-2 rounded-lg border border-indigo-100 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-indigo-700">
                    {aiResult.results.length} suggested student(s)
                  </span>
                  {aiResult.results.length > 0 && (
                    <button
                      type="button"
                      onClick={addAllSuggested}
                      className="text-xs font-semibold text-brand-600 hover:underline"
                    >
                      + Add all to newsletter
                    </button>
                  )}
                </div>
                {aiResult.results.map((r) => {
                  const isSelected = selectedIds.includes(r.student_id);
                  return (
                    <div
                      key={r.student_id}
                      className="flex items-center justify-between gap-2 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-slate-900">
                          {r.full_name}{" "}
                          <span className="font-normal text-brand-600">
                            ({Math.round(r.match_score * 100)}%)
                          </span>
                        </div>
                        <div className="truncate text-slate-500">
                          {r.department} • {r.skills.slice(0, 3).join(", ")}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleStudent(r.student_id)}
                        className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                          isSelected
                            ? "bg-emerald-600 text-white"
                            : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {isSelected ? "Added" : "+ Add"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Newsletter Builder Form */}
          <form onSubmit={handleGenerate} className="card space-y-4 p-5">
            <h2 className="text-sm font-bold text-slate-900">Edition Settings</h2>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setScope("college")}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  scope === "college"
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Whole College
              </button>
              <button
                type="button"
                onClick={() => setScope("department")}
                className={`rounded-md py-1.5 text-xs font-semibold transition ${
                  scope === "department"
                    ? "bg-white text-brand-700 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Department-Wise
              </button>
            </div>

            {scope === "department" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="input-field"
                >
                  {(options?.departments || []).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Newsletter Title
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Academic Year
                </label>
                <input
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  placeholder="2025-2026"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Design Theme
                </label>
                <select
                  value={theme}
                  onChange={(e) =>
                    setTheme(
                      e.target.value as "uiet_dark" | "editorial" | "modern" | "classic"
                    )
                  }
                  className="input-field"
                >
                  <option value="uiet_dark">UIET Dark (Charcoal &amp; Cyan)</option>
                  <option value="editorial">Editorial Navy &amp; Gold</option>
                  <option value="modern">Modern Slate &amp; Indigo</option>
                  <option value="classic">Classic Forest &amp; Gold</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Subtitle</label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Editor&rsquo;s Note (optional)
              </label>
              <textarea
                rows={2}
                value={editorNote}
                onChange={(e) => setEditorNote(e.target.value)}
                placeholder="Leave blank to auto-generate an editorial introduction..."
                className="input-field"
              />
            </div>

            {/* Student Selection Checklist */}
            <div className="space-y-2 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={useCurated}
                    onChange={(e) => setUseCurated(e.target.checked)}
                    className="rounded border-slate-300 text-brand-600"
                  />
                  Hand-pick students ({useCurated ? selectedIds.length : `All ${visibleStudents.length}`})
                </label>
                {useCurated && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedIds(visibleStudents.map((s) => s.student_id))}
                      className="text-brand-600 hover:underline"
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="text-slate-500 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>

              <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                {visibleStudents.map((s) => {
                  const checked = !useCurated || selectedIds.includes(s.student_id);
                  return (
                    <label
                      key={s.student_id}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-xs hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudent(s.student_id)}
                          className="rounded border-slate-300 text-brand-600"
                        />
                        <span className="truncate font-medium text-slate-800">{s.full_name}</span>
                        <span className="text-slate-400">({s.department})</span>
                      </span>
                      {checked && useCurated && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            <button type="submit" disabled={generating} className="btn-primary w-full !py-2.5">
              <Sparkles className="h-4 w-4" />
              {generating ? "Generating Edition..." : "Generate Newsletter"}
            </button>
          </form>

          {/* Saved Editions */}
          {archive.length > 0 && (
            <div className="card space-y-2 p-5">
              <h2 className="text-sm font-bold text-slate-900">Saved Editions ({archive.length})</h2>
              <div className="space-y-2">
                {archive.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                      activeNewsletter?.id === item.id
                        ? "border-brand-400 bg-brand-50/50"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openSaved(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-semibold text-slate-900">{item.title}</div>
                      <div className="text-slate-500">
                        {item.academic_year} •{" "}
                        {item.scope === "college" ? "College" : item.department} •{" "}
                        {item.student_count} students
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSaved(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Live Editorial Preview */}
        <div className="lg:col-span-7">
          {activeNewsletter ? (
            <NewsletterPreview newsletter={activeNewsletter} />
          ) : (
            <div className="card flex min-h-[420px] flex-col items-center justify-center p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <Newspaper className="h-7 w-7" />
              </div>
              <h2 className="font-editorial mt-5 text-2xl font-bold text-slate-900">
                Your Newsletter Preview
              </h2>
              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Choose Whole College or a specific department, optionally curate students using the
                AI Selector Bot, and click Generate Newsletter to preview the print-ready edition.
              </p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
