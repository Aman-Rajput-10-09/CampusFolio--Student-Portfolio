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
  Wand2,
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

const DEFAULT_BRANCH = "Information Technology";

export function AdminNewsletterPage() {
  const [options, setOptions] = useState<NewsletterOptions | null>(null);
  const [archive, setArchive] = useState<NewsletterSummary[]>([]);
  const [activeNewsletter, setActiveNewsletter] = useState<NewsletterDetail | null>(null);
  const [activeTab, setActiveTab] = useState<"setup" | "pages" | "archive">("setup");

  // Simplified IT-first builder state
  const [title, setTitle] = useState("I.T. Annual Newsletter");
  const [subtitle, setSubtitle] = useState(
    "Celebrating innovation, research, hackathons, and achievements across the Department of Information Technology."
  );
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [department, setDepartment] = useState(DEFAULT_BRANCH);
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
  const [msgRole, setMsgRole] = useState("Head of Department, I.T.");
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
    if (archRes.length > 0 && !activeNewsletter) {
      const detail = await apiRequest<NewsletterDetail>(`/admin/newsletters/${archRes[0].id}`);
      setActiveNewsletter(detail);
    }
  }, [activeNewsletter]);

  useEffect(() => {
    loadStudio();
  }, [loadStudio]);

  const branchStudents = useMemo(() => {
    if (!options) return [];
    return options.students.filter((s) => s.department === department);
  }, [options, department]);

  const toggleStudent = (id: string) => {
    setUseCurated(true);
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runGenerate = async (curatedOverride?: string[] | null) => {
    setError(null);
    setGenerating(true);
    try {
      const finalCurated =
        curatedOverride !== undefined
          ? curatedOverride
          : useCurated && selectedIds.length > 0
            ? selectedIds
            : null;
      const created = await apiRequest<NewsletterDetail>("/admin/newsletters", {
        method: "POST",
        body: JSON.stringify({
          title,
          subtitle,
          academic_year: academicYear,
          scope: "department",
          department,
          theme,
          editor_note: editorNote,
          selected_student_ids: finalCurated,
          students_per_page: Number(studentsPerPage),
          include_charts: includeCharts,
          include_spotlight: includeSpotlight,
        }),
      });
      setActiveNewsletter(created);
      const archRes = await apiRequest<NewsletterSummary[]>("/admin/newsletters");
      setArchive(archRes);
      setActiveTab("pages");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not generate newsletter.");
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    runGenerate();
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
          department,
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
      if (!res.ok) throw new Error(`Upload failed (${res.status})`);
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
    const data =
      addPageType === "editorial_message"
        ? { author: msgAuthor || "Dr. HOD, I.T.", role: msgRole, body: msgBody }
        : { date: eventDate, description: eventDesc, images: uploadedImages };

    const updated = await apiRequest<NewsletterDetail>(
      `/admin/newsletters/${activeNewsletter.id}/pages`,
      {
        method: "POST",
        body: JSON.stringify({ type: addPageType, title: newPageTitle.trim(), data }),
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
    if (activeNewsletter?.id === id) setActiveNewsletter(null);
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
      {/* Simple, Clean Top Hero Bar with 1-Click Create */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-600/20">
            <Newspaper className="h-3.5 w-3.5" /> Department of Information Technology
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            I.T. Newsletter Studio
          </h1>
          <p className="mt-0.5 text-sm text-slate-600">
            {branchStudents.length} active I.T. students ready • Generate a complete A4 issue with
            charts &amp; spotlight in one click.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={generating}
            onClick={() => runGenerate(null)}
            className="btn-primary !px-5 !py-2.5 shadow"
          >
            <Wand2 className="h-4 w-4" />
            {generating ? "Creating..." : "1-Click Create I.T. Newsletter"}
          </button>
          {activeNewsletter && (
            <>
              <button onClick={handleDownloadHtml} className="btn-secondary">
                <Download className="h-4 w-4" />
                HTML
              </button>
              <button onClick={() => window.print()} className="btn-secondary">
                <Printer className="h-4 w-4" />
                Save PDF
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="no-print mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Clean 3-Tab Left Sidebar */}
        <div className="no-print lg:col-span-4">
          <div className="card overflow-hidden">
            {/* Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab("setup")}
                className={`py-3 transition ${
                  activeTab === "setup"
                    ? "border-b-2 border-brand-600 bg-white text-brand-700"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                1. Setup
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("pages")}
                className={`py-3 transition ${
                  activeTab === "pages"
                    ? "border-b-2 border-brand-600 bg-white text-brand-700"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                2. AI &amp; Pages
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("archive")}
                className={`py-3 transition ${
                  activeTab === "archive"
                    ? "border-b-2 border-brand-600 bg-white text-brand-700"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                3. Saved ({archive.length})
              </button>
            </div>

            <div className="p-5">
              {/* TAB 1: SIMPLE SETUP */}
              {activeTab === "setup" && (
                <form onSubmit={handleGenerate} className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Branch
                    </label>
                    <input
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="input-field bg-slate-50 font-semibold text-slate-800"
                      readOnly
                    />
                  </div>

                  <div>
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

                  <div className="grid grid-cols-2 gap-3">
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
                        <option value={1}>1 / page</option>
                        <option value={2}>2 / page</option>
                        <option value={3}>3 / page</option>
                        <option value={4}>4 / page</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Design Theme
                    </label>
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

                  <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-xs font-medium text-slate-700">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeCharts}
                        onChange={(e) => setIncludeCharts(e.target.checked)}
                        className="rounded border-slate-300 text-brand-600"
                      />
                      Add Pie &amp; Bar Analytics Charts
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeSpotlight}
                        onChange={(e) => setIncludeSpotlight(e.target.checked)}
                        className="rounded border-slate-300 text-brand-600"
                      />
                      Add Student Spotlight Cover Feature
                    </label>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Editor&rsquo;s Note (optional)
                    </label>
                    <textarea
                      rows={2}
                      value={editorNote}
                      onChange={(e) => setEditorNote(e.target.value)}
                      placeholder="Leave blank to auto-write..."
                      className="input-field"
                    />
                  </div>

                  <button type="submit" disabled={generating} className="btn-primary w-full !py-2.5">
                    <Sparkles className="h-4 w-4" />
                    {generating ? "Generating..." : "Generate I.T. Newsletter"}
                  </button>
                </form>
              )}

              {/* TAB 2: AI PICK & PAGES */}
              {activeTab === "pages" && (
                <div className="space-y-5">
                  {/* AI Student Selector Bot */}
                  <div className="space-y-2.5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <Bot className="h-4 w-4 text-brand-600" />
                      AI Student Selector Bot
                    </div>
                    <form onSubmit={handleAiSuggest} className="flex gap-1.5">
                      <input
                        value={aiQuery}
                        onChange={(e) => setAiQuery(e.target.value)}
                        placeholder="e.g. robotics, GATE, AI publication"
                        className="input-field flex-1 !py-1.5 text-xs"
                      />
                      <button type="submit" disabled={aiLoading} className="btn-primary !px-3">
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                    {aiResult && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold text-indigo-700">
                            {aiResult.results.length} matches
                          </span>
                          <button
                            type="button"
                            onClick={addAllSuggested}
                            className="font-semibold text-brand-600 hover:underline"
                          >
                            + Add all
                          </button>
                        </div>
                        {aiResult.results.slice(0, 5).map((r) => {
                          const added = selectedIds.includes(r.student_id);
                          return (
                            <div
                              key={r.student_id}
                              className="flex items-center justify-between rounded bg-white px-2.5 py-1.5 text-xs"
                            >
                              <span className="truncate font-medium text-slate-800">
                                {r.full_name}{" "}
                                <span className="text-[10px] text-brand-600">
                                  {Math.round(r.match_score * 100)}%
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleStudent(r.student_id)}
                                className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                                  added ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
                                }`}
                              >
                                {added ? "Added" : "+ Add"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {useCurated && selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => runGenerate(selectedIds)}
                        className="btn-primary w-full !py-1.5 text-xs"
                      >
                        Regenerate with {selectedIds.length} Selected
                      </button>
                    )}
                  </div>

                  {/* Page Reorder List */}
                  {activeNewsletter && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-brand-600" />
                          Pages ({activeNewsletter.pages.length})
                        </span>
                        <span className="text-[10px] font-normal text-slate-500">
                          Auto-updates TOC
                        </span>
                      </div>
                      <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
                        {activeNewsletter.pages.map((p, idx) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0 truncate">
                              <span className="mr-1.5 font-mono text-[10px] font-bold text-slate-500">
                                {String(p.page_number || 0).padStart(2, "0")}
                              </span>
                              <span className="font-medium text-slate-800">{p.title}</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMovePage(idx, -1)}
                                className="rounded p-1 hover:bg-white disabled:opacity-30"
                                title="Move up"
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === activeNewsletter.pages.length - 1}
                                onClick={() => handleMovePage(idx, 1)}
                                className="rounded p-1 hover:bg-white disabled:opacity-30"
                                title="Move down"
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                              {p.type !== "cover" && p.type !== "toc" && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePage(p.id)}
                                  className="rounded p-1 text-slate-400 hover:text-rose-600"
                                  title="Delete page"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Add Custom Page */}
                  {activeNewsletter && (
                    <form onSubmit={handleAddCustomPage} className="space-y-2 border-t pt-4">
                      <div className="text-xs font-bold text-slate-900">+ Add Custom Page</div>
                      <select
                        value={addPageType}
                        onChange={(e) =>
                          setAddPageType(e.target.value as "editorial_message" | "event_gallery")
                        }
                        className="input-field !py-1.5 text-xs"
                      >
                        <option value="editorial_message">Words from HOD / Faculty</option>
                        <option value="event_gallery">Event Photo Gallery</option>
                      </select>
                      <input
                        required
                        value={newPageTitle}
                        onChange={(e) => setNewPageTitle(e.target.value)}
                        placeholder="Page title"
                        className="input-field !py-1.5 text-xs"
                      />
                      {addPageType === "editorial_message" ? (
                        <>
                          <input
                            value={msgAuthor}
                            onChange={(e) => setMsgAuthor(e.target.value)}
                            placeholder="Author (e.g. Dr. HOD)"
                            className="input-field !py-1.5 text-xs"
                          />
                          <textarea
                            rows={2}
                            value={msgBody}
                            onChange={(e) => setMsgBody(e.target.value)}
                            placeholder="Message..."
                            className="input-field text-xs"
                          />
                        </>
                      ) : (
                        <>
                          <input
                            value={eventDate}
                            onChange={(e) => setEventDate(e.target.value)}
                            placeholder="Date (e.g. March 2026)"
                            className="input-field !py-1.5 text-xs"
                          />
                          <textarea
                            rows={2}
                            value={eventDesc}
                            onChange={(e) => setEventDesc(e.target.value)}
                            placeholder="Event caption..."
                            className="input-field text-xs"
                          />
                          <label className="btn-secondary w-full cursor-pointer !py-1.5 text-xs">
                            <ImagePlus className="h-3.5 w-3.5" />
                            {uploading
                              ? "Uploading..."
                              : `Upload Photo (${uploadedImages.length})`}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleImageUpload}
                              className="hidden"
                            />
                          </label>
                        </>
                      )}
                      <button type="submit" className="btn-primary w-full !py-1.5 text-xs">
                        <Plus className="h-3.5 w-3.5" /> Add Page
                      </button>
                    </form>
                  )}

                  {/* Quick Student Checklist */}
                  <div className="space-y-1.5 border-t pt-4">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                      <span>I.T. Students ({branchStudents.length})</span>
                      {useCurated && (
                        <button
                          type="button"
                          onClick={() => {
                            setUseCurated(false);
                            setSelectedIds([]);
                          }}
                          className="text-[11px] font-normal text-brand-600 hover:underline"
                        >
                          Use all
                        </button>
                      )}
                    </div>
                    <div className="max-h-36 space-y-1 overflow-y-auto">
                      {branchStudents.map((s) => {
                        const checked = !useCurated || selectedIds.includes(s.student_id);
                        return (
                          <label
                            key={s.student_id}
                            className="flex cursor-pointer items-center justify-between rounded px-2 py-1 text-xs hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleStudent(s.student_id)}
                                className="rounded border-slate-300 text-brand-600"
                              />
                              <span className="truncate text-slate-800">{s.full_name}</span>
                            </span>
                            {checked && useCurated && (
                              <Check className="h-3 w-3 text-emerald-600" />
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: SAVED EDITIONS */}
              {activeTab === "archive" && (
                <div className="space-y-2">
                  {archive.length === 0 ? (
                    <p className="py-8 text-center text-xs text-slate-500">
                      No saved editions yet. Click <strong>1-Click Create</strong> above!
                    </p>
                  ) : (
                    archive.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs ${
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
                          className="text-slate-400 hover:text-rose-600"
                          title="Delete edition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Live A4 Magazine Preview */}
        <div className="lg:col-span-8">
          {activeNewsletter ? (
            <NewsletterPreview newsletter={activeNewsletter} />
          ) : (
            <div className="card flex min-h-[460px] flex-col items-center justify-center p-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
                <Newspaper className="h-7 w-7" />
              </div>
              <h2 className="mt-5 text-2xl font-bold text-slate-900">
                Ready to Build Your I.T. Annual Newsletter
              </h2>
              <p className="mt-2 max-w-md text-sm text-slate-500">
                Click <strong>1-Click Create I.T. Newsletter</strong> above to automatically assemble
                the cover, table of contents, Recharts analytics, spotlight feature, and paginated
                student achievements.
              </p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
