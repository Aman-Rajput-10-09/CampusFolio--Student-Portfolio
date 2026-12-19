import {
  ArrowDown,
  ArrowUp,
  Bot,
  Check,
  Download,
  ImagePlus,
  Layers,
  Newspaper,
  Plus,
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
import { ApiError, apiRequest, getStoredToken } from "../lib/api";
import type {
  MediaAsset,
  NewsletterDetail,
  NewsletterOptions,
  NewsletterSummary,
  NewsletterTheme,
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
  const [theme, setTheme] = useState<NewsletterTheme>("uiet_dark");
  const [editorNote, setEditorNote] = useState("");
  const [studentsPerPage, setStudentsPerPage] = useState(2);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeSpotlight, setIncludeSpotlight] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [useCurated, setUseCurated] = useState(false);

  // AI Bot selector state
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<RagQueryResponse | null>(null);

  // Add Page / Media Upload state
  const [addPageType, setAddPageType] = useState<"editorial_message" | "event_gallery">(
    "editorial_message"
  );
  const [newPageTitle, setNewPageTitle] = useState("");
  const [msgAuthor, setMsgAuthor] = useState("");
  const [msgRole, setMsgRole] = useState("Head of Department");
  const [msgBody, setMsgBody] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [uploadedImages, setUploadedImages] = useState<{ url: string; caption: string }[]>([]);
  const [uploading, setUploading] = useState(false);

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
          students_per_page: Number(studentsPerPage),
          include_charts: includeCharts,
          include_spotlight: includeSpotlight,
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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("caption", file.name);
      form.append("category", "event");
      const token = getStoredToken();
      const res = await fetch("/api/v1/admin/media", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (!res.ok) {
        throw new Error(`Upload failed (${res.status})`);
      }
      const asset = (await res.json()) as MediaAsset;
      setUploadedImages((prev) => [...prev, { url: asset.url, caption: asset.caption }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddCustomPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNewsletter || !newPageTitle.trim()) return;
    setError(null);
    const data =
      addPageType === "editorial_message"
        ? { author: msgAuthor || "Editorial Board", role: msgRole, body: msgBody }
        : { date: eventDate, description: eventDesc, images: uploadedImages };

    const updated = await apiRequest<NewsletterDetail>(
      `/admin/newsletters/${activeNewsletter.id}/pages`,
      {
        method: "POST",
        body: JSON.stringify({
          type: addPageType,
          title: newPageTitle.trim(),
          data,
        }),
      }
    );
    setActiveNewsletter(updated);
    setNewPageTitle("");
    setMsgBody("");
    setEventDesc("");
    setUploadedImages([]);
  };

  const handleMovePage = async (index: number, delta: -1 | 1) => {
    if (!activeNewsletter) return;
    const ids = activeNewsletter.pages.map((p) => p.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    const updated = await apiRequest<NewsletterDetail>(
      `/admin/newsletters/${activeNewsletter.id}/pages/reorder`,
      { method: "POST", body: JSON.stringify({ page_ids: ids }) }
    );
    setActiveNewsletter(updated);
  };

  const handleDeletePage = async (pageId: string) => {
    if (!activeNewsletter) return;
    const updated = await apiRequest<NewsletterDetail>(
      `/admin/newsletters/${activeNewsletter.id}/pages/${pageId}`,
      { method: "DELETE" }
    );
    setActiveNewsletter(updated);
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
            <Newspaper className="h-3.5 w-3.5" /> Dynamic Multi-Page Newsletter Pipeline
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Create Student Newsletters
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Auto-paginated A4 issues with Recharts Pie &amp; Bar analytics, AI student selection,
            image uploads, and live page reordering.
          </p>
        </div>

        {activeNewsletter && (
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {activeNewsletter.pages.length} Pages
            </span>
            <button onClick={handleDownloadHtml} className="btn-secondary">
              <Download className="h-4 w-4" />
              HTML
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

          {/* Pipeline Builder Form */}
          <form onSubmit={handleGenerate} className="card space-y-4 p-5">
            <h2 className="text-sm font-bold text-slate-900">Edition &amp; Pagination Settings</h2>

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
                <label className="mb-1 block text-xs font-medium text-slate-700">Title</label>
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
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Students / Page
                </label>
                <select
                  value={studentsPerPage}
                  onChange={(e) => setStudentsPerPage(Number(e.target.value))}
                  className="input-field"
                >
                  <option value={1}>1 per page (Detailed)</option>
                  <option value={2}>2 per page (UIET Style)</option>
                  <option value={3}>3 per page (Compact)</option>
                  <option value={4}>4 per page (Dense)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">Theme</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as NewsletterTheme)}
                  className="input-field"
                >
                  <option value="uiet_dark">UIET Dark (Charcoal &amp; Cyan)</option>
                  <option value="editorial">Editorial Navy &amp; Gold</option>
                  <option value="modern">Modern Slate &amp; Indigo</option>
                  <option value="classic">Classic Forest &amp; Gold</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeCharts}
                  onChange={(e) => setIncludeCharts(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600"
                />
                Include Pie &amp; Bar Charts
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeSpotlight}
                  onChange={(e) => setIncludeSpotlight(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600"
                />
                Include Spotlight Page
              </label>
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
                placeholder="Auto-generated if left blank..."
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

              <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                {visibleStudents.map((s) => {
                  const checked = !useCurated || selectedIds.includes(s.student_id);
                  return (
                    <label
                      key={s.student_id}
                      className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1 text-xs hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudent(s.student_id)}
                          className="rounded border-slate-300 text-brand-600"
                        />
                        <span className="truncate font-medium text-slate-800">{s.full_name}</span>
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
              {generating ? "Running Pipeline..." : "Generate Newsletter"}
            </button>
          </form>

          {/* Dynamic Page Manager (Add / Reorder / Delete Pages + Image Uploads) */}
          {activeNewsletter && (
            <div className="card space-y-4 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Layers className="h-4 w-4 text-brand-600" />
                  Pages ({activeNewsletter.pages.length})
                </h2>
                <span className="text-[11px] text-slate-500">TOC auto-updates</span>
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {activeNewsletter.pages.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-xs"
                  >
                    <div className="min-w-0 truncate">
                      <span className="mr-1.5 font-mono text-[10px] font-bold text-slate-500">
                        {String(p.page_number || 0).padStart(2, "0")}
                      </span>
                      <span className="font-semibold text-slate-800">{p.title}</span>
                      <span className="ml-1.5 text-[10px] uppercase text-slate-400">
                        {p.type.replace("_", " ")}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMovePage(idx, -1)}
                        className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeNewsletter.pages.length - 1}
                        onClick={() => handleMovePage(idx, 1)}
                        className="rounded p-1 text-slate-500 hover:bg-white disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      {p.type !== "cover" && p.type !== "toc" && (
                        <button
                          type="button"
                          onClick={() => handleDeletePage(p.id)}
                          className="rounded p-1 text-slate-400 hover:text-rose-600"
                          title="Delete page"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddCustomPage} className="space-y-2.5 border-t pt-4">
                <div className="text-xs font-bold text-slate-800">+ Add Custom Page</div>
                <select
                  value={addPageType}
                  onChange={(e) =>
                    setAddPageType(e.target.value as "editorial_message" | "event_gallery")
                  }
                  className="input-field"
                >
                  <option value="editorial_message">Editorial Message (HOD / Principal)</option>
                  <option value="event_gallery">Event Photo Gallery (with Images)</option>
                </select>
                <input
                  required
                  value={newPageTitle}
                  onChange={(e) => setNewPageTitle(e.target.value)}
                  placeholder={
                    addPageType === "editorial_message"
                      ? "e.g. Words from the HOD"
                      : "e.g. Event — GOONJ 2026"
                  }
                  className="input-field"
                />
                {addPageType === "editorial_message" ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        value={msgAuthor}
                        onChange={(e) => setMsgAuthor(e.target.value)}
                        placeholder="Author name"
                        className="input-field"
                      />
                      <input
                        value={msgRole}
                        onChange={(e) => setMsgRole(e.target.value)}
                        placeholder="Role / Title"
                        className="input-field"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={msgBody}
                      onChange={(e) => setMsgBody(e.target.value)}
                      placeholder="Write the message..."
                      className="input-field"
                    />
                  </>
                ) : (
                  <>
                    <input
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      placeholder="Date (e.g. March 2026)"
                      className="input-field"
                    />
                    <textarea
                      rows={2}
                      value={eventDesc}
                      onChange={(e) => setEventDesc(e.target.value)}
                      placeholder="Short event summary..."
                      className="input-field"
                    />
                    <label className="btn-secondary w-full cursor-pointer text-xs">
                      <ImagePlus className="h-4 w-4" />
                      {uploading
                        ? "Uploading..."
                        : `Upload Event Photo (${uploadedImages.length} attached)`}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </>
                )}
                <button type="submit" className="btn-primary w-full">
                  <Plus className="h-4 w-4" />
                  Add Page to Issue
                </button>
              </form>
            </div>
          )}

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
                        {item.academic_year} • {item.page_count || "—"} pages •{" "}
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

        {/* Right Live Dynamic A4 Preview */}
        <div className="lg:col-span-7">
          {activeNewsletter ? (
            <NewsletterPreview newsletter={activeNewsletter} />
          ) : (
            <div className="card flex min-h-[420px] flex-col items-center justify-center p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                <Newspaper className="h-7 w-7" />
              </div>
              <h2 className="font-editorial mt-5 text-2xl font-bold text-slate-900">
                Your Dynamic Newsletter Preview
              </h2>
              <p className="mt-2 max-w-sm text-sm text-slate-500">
                Configure scope, students per page, charts, and AI selections — then click Generate
                Newsletter to preview your multi-page A4 issue.
              </p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
