import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  Download,
  FolderOpen,
  ImagePlus,
  Layers,
  Newspaper,
  Plus,
  Printer,
  Send,
  Sparkles,
  Trash2,
  Users,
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

const STEPS = [
  { id: 1, title: "Basics", desc: "Title, year & theme" },
  { id: 2, title: "Pick Students", desc: "All or AI-selected" },
  { id: 3, title: "Extras", desc: "HOD note & photos" },
  { id: 4, title: "Preview & PDF", desc: "Review & export" },
] as const;

const THEME_CARDS: {
  id: NewsletterTheme;
  name: string;
  desc: string;
  bg: string;
  accent: string;
}[] = [
  {
    id: "uiet_dark",
    name: "UIET Dark",
    desc: "Charcoal & Ice Cyan (PDF Match)",
    bg: "#141618",
    accent: "#c9f0f3",
  },
  {
    id: "editorial",
    name: "Editorial Navy",
    desc: "Deep Navy & Warm Gold",
    bg: "#0f1e36",
    accent: "#fde68a",
  },
  {
    id: "modern",
    name: "Modern Slate",
    desc: "Slate & Indigo Accent",
    bg: "#0f172a",
    accent: "#a5b4fc",
  },
  {
    id: "classic",
    name: "Classic Forest",
    desc: "Forest Green & Gold",
    bg: "#11281e",
    accent: "#fef08a",
  },
];

interface QueuedExtraPage {
  localId: string;
  type: "editorial_message" | "event_gallery";
  title: string;
  data: Record<string, any>;
}

export function AdminNewsletterPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [showArchive, setShowArchive] = useState(false);
  const [showPageOrder, setShowPageOrder] = useState(false);

  const [options, setOptions] = useState<NewsletterOptions | null>(null);
  const [archive, setArchive] = useState<NewsletterSummary[]>([]);
  const [activeNewsletter, setActiveNewsletter] = useState<NewsletterDetail | null>(null);

  // Step 1: Basics
  const [title, setTitle] = useState("I.T. Annual Newsletter");
  const [subtitle, setSubtitle] = useState(
    "Celebrating innovation, research, hackathons, and student achievements across the Department of Information Technology."
  );
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [theme, setTheme] = useState<NewsletterTheme>("uiet_dark");
  const [studentsPerPage, setStudentsPerPage] = useState(2);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeSpotlight, setIncludeSpotlight] = useState(false);

  // Step 2: Students
  const [studentMode, setStudentMode] = useState<"top" | "all" | "pick">("all");
  const [topN, setTopN] = useState<number>(6);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [aiQuery, setAiQuery] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<RagQueryResponse | null>(null);

  // Step 3: Extras (Optional)
  const [editorNote, setEditorNote] = useState("");
  const [queuedPages, setQueuedPages] = useState<QueuedExtraPage[]>([]);
  const [extraType, setExtraType] = useState<"editorial_message" | "event_gallery">(
    "editorial_message"
  );
  const [extraTitle, setExtraTitle] = useState("");
  const [msgAuthor, setMsgAuthor] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventDesc, setEventDesc] = useState("");
  const [uploadedImages, setUploadedImages] = useState<{ url: string; caption: string }[]>([]);
  const [uploading, setUploading] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [optRes, archRes] = await Promise.all([
      apiRequest<NewsletterOptions>("/admin/newsletters/options"),
      apiRequest<NewsletterSummary[]>("/admin/newsletters"),
    ]);
    setOptions(optRes);
    setArchive(archRes);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const branchStudents = useMemo(() => {
    if (!options) return [];
    const itOnly = options.students.filter((s) => s.department === DEFAULT_BRANCH);
    return itOnly.length > 0 ? itOnly : options.students;
  }, [options]);

  const toggleStudent = (id: string) => {
    setStudentMode("pick");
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
          department: DEFAULT_BRANCH,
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
    setStudentMode("pick");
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

  const handleQueueExtraPage = () => {
    if (!extraTitle.trim()) return;
    const data =
      extraType === "editorial_message"
        ? { author: msgAuthor || "Dr. HOD, I.T.", role: "Head of Department, I.T.", body: msgBody }
        : { date: eventDate, description: eventDesc, images: uploadedImages };
    setQueuedPages((prev) => [
      ...prev,
      { localId: crypto.randomUUID(), type: extraType, title: extraTitle.trim(), data },
    ]);
    setExtraTitle("");
    setMsgAuthor("");
    setMsgBody("");
    setEventDate("");
    setEventDesc("");
    setUploadedImages([]);
  };

  const handleGenerate = async () => {
    setError(null);
    setGenerating(true);
    try {
      const useCurated = studentMode === "pick" && selectedIds.length > 0;
      let created = await apiRequest<NewsletterDetail>("/admin/newsletters", {
        method: "POST",
        body: JSON.stringify({
          title,
          subtitle,
          academic_year: academicYear,
          scope: "department",
          department: DEFAULT_BRANCH,
          theme,
          editor_note: editorNote,
          selected_student_ids: useCurated ? selectedIds : null,
          top_n: studentMode === "top" ? topN : null,
          students_per_page: studentsPerPage,
          include_charts: includeCharts,
          include_spotlight: includeSpotlight,
          include_faculty: true,
          include_publications: true,
          include_placements: false,
        }),
      });

      // Attach any queued extra pages (HOD message, Event galleries)
      for (const qp of queuedPages) {
        created = await apiRequest<NewsletterDetail>(
          `/admin/newsletters/${created.id}/pages`,
          {
            method: "POST",
            body: JSON.stringify({ type: qp.type, title: qp.title, data: qp.data }),
          }
        );
      }

      setActiveNewsletter(created);
      const archRes = await apiRequest<NewsletterSummary[]>("/admin/newsletters");
      setArchive(archRes);
      setStep(4);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not generate newsletter.");
    } finally {
      setGenerating(false);
    }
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
    setShowArchive(false);
    setStep(4);
  };

  const deleteSaved = async (id: string) => {
    await apiRequest(`/admin/newsletters/${id}`, { method: "DELETE" });
    setArchive(await apiRequest<NewsletterSummary[]>("/admin/newsletters"));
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
      {/* Clean Header */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-semibold text-cyan-800 ring-1 ring-cyan-600/20">
            <Newspaper className="h-3.5 w-3.5" /> Department of Information Technology
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Create I.T. Annual Newsletter
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowArchive((v) => !v)}
          className="btn-secondary"
        >
          <FolderOpen className="h-4 w-4" />
          Saved Editions ({archive.length})
        </button>
      </div>

      {/* Collapsible Saved Editions Drawer */}
      {showArchive && (
        <div className="no-print card mb-6 p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900">Saved Newsletters</h2>
          {archive.length === 0 ? (
            <p className="text-xs text-slate-500">No saved editions yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {archive.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => openSaved(item.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate font-semibold text-slate-900">{item.title}</div>
                    <div className="text-slate-500">
                      {item.academic_year} • {item.page_count || "—"} pages • {item.student_count}{" "}
                      students
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSaved(item.id)}
                    className="text-slate-400 hover:text-rose-600"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Horizontal 4-Step Progress Bar */}
      <nav aria-label="Newsletter steps" className="no-print mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isDone = step > s.id;
          const canJump = s.id < 4 || Boolean(activeNewsletter);
          return (
            <button
              key={s.id}
              type="button"
              disabled={!canJump}
              onClick={() => setStep(s.id)}
              className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                isCurrent
                  ? "border-brand-600 bg-brand-50/70 shadow-sm"
                  : isDone
                    ? "border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50"
                    : "border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  isCurrent
                    ? "bg-brand-600 text-white"
                    : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-600"
                }`}
              >
                {isDone ? <Check className="h-4 w-4" /> : s.id}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {s.title}
                </span>
                <span className="block truncate text-xs text-slate-500">{s.desc}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {error && (
        <div className="no-print mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* ═══════════════ STEP 1: BASICS ═══════════════ */}
      {step === 1 && (
        <div className="mx-auto max-w-3xl space-y-5">
          {archive.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4">
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Ready to view: {archive[0].title} ({archive[0].academic_year})
                </div>
                <div className="text-xs text-slate-600">
                  {archive[0].page_count || 0} pages • Includes charts, student photos &amp;
                  certificates
                </div>
              </div>
              <button
                type="button"
                onClick={() => openSaved(archive[0].id)}
                className="btn-primary !px-5"
              >
                Open Full Issue →
              </button>
            </div>
          )}

          <div className="card space-y-6 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Step 1: Set Up Your Edition</h2>
            <p className="mt-1 text-sm text-slate-600">
              Give your I.T. newsletter a title, pick a look, and choose what to include.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="nl-title" className="mb-1.5 block text-sm font-medium text-slate-700">
                Newsletter Title
              </label>
              <input
                id="nl-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-field !py-2.5 text-base"
              />
            </div>
            <div>
              <label htmlFor="nl-year" className="mb-1.5 block text-sm font-medium text-slate-700">
                Academic Year
              </label>
              <input
                id="nl-year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="input-field !py-2.5 text-base"
              />
            </div>
          </div>

          <div>
            <label htmlFor="nl-sub" className="mb-1.5 block text-sm font-medium text-slate-700">
              Cover Subtitle
            </label>
            <input
              id="nl-sub"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">Choose Design Theme</div>
            <div className="grid gap-3 sm:grid-cols-2">
              {THEME_CARDS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                    theme === t.id
                      ? "border-brand-600 bg-brand-50/40 ring-2 ring-brand-500/20"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg shadow-sm"
                    style={{ backgroundColor: t.bg }}
                  >
                    <span
                      className="h-5 w-5 rounded-full"
                      style={{ backgroundColor: t.accent }}
                    />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{t.name}</div>
                    <div className="text-xs text-slate-500">{t.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-sm font-medium text-slate-700">Students per page</div>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setStudentsPerPage(num)}
                    className={`rounded-lg border py-2 text-sm font-semibold transition ${
                      studentsPerPage === num
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                2 per page matches the official UIET newsletter PDF.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-sm font-medium text-slate-700">Auto-Generated Sections</div>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={includeCharts}
                  onChange={(e) => setIncludeCharts(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600"
                />
                <BarChart3 className="h-4 w-4 text-brand-600" />
                <span>Pie &amp; Bar Analytics Charts</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 p-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={includeSpotlight}
                  onChange={(e) => setIncludeSpotlight(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600"
                />
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span>Student Spotlight Feature Page</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-200 pt-5">
            <button type="button" onClick={() => setStep(2)} className="btn-primary !px-6 !py-2.5">
              Next: Pick Students
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        </div>
      )}

      {/* ═══════════════ STEP 2: PICK STUDENTS ═══════════════ */}
      {step === 2 && (
        <div className="card mx-auto max-w-4xl space-y-6 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Step 2: Which I.T. Students Should Be Included?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Include everyone automatically, or let the AI bot help you hand-pick students.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => setStudentMode("top")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                studentMode === "top"
                  ? "border-brand-600 bg-brand-50/50 ring-2 ring-brand-500/20"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Top {topN} Overall</div>
                <div className="mt-1 text-xs text-slate-600">
                  Ranked by projects, awards, publications, internships &amp; CGPA.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStudentMode("all")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                studentMode === "all"
                  ? "border-brand-600 bg-brand-50/50 ring-2 ring-brand-500/20"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  All I.T. ({branchStudents.length})
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Include every verified student in the branch.
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setStudentMode("pick")}
              className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
                studentMode === "pick"
                  ? "border-brand-600 bg-brand-50/50 ring-2 ring-brand-500/20"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Hand-Pick / AI ({selectedIds.length})
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Use RAG AI bot to search &amp; curate manually.
                </div>
              </div>
            </button>
          </div>

          {studentMode === "top" && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <span className="text-sm font-semibold text-slate-900">Feature Top</span>
              {[4, 6, 8, 10].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTopN(n)}
                  className={`rounded-lg border px-4 py-1.5 text-sm font-bold transition ${
                    topN === n
                      ? "border-amber-600 bg-amber-600 text-white"
                      : "border-amber-300 bg-white text-slate-800 hover:bg-amber-100"
                  }`}
                >
                  Top {n}
                </button>
              ))}
              <span className="text-xs text-slate-600">
                students (not ranked by CGPA alone!)
              </span>
            </div>
          )}

          {studentMode === "pick" && (
            <div className="space-y-5">
              {/* AI Assistant */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Bot className="h-4 w-4 text-brand-600" />
                  Ask AI Bot Who to Feature
                </div>
                <form onSubmit={handleAiSuggest} className="flex gap-2">
                  <input
                    value={aiQuery}
                    onChange={(e) => setAiQuery(e.target.value)}
                    placeholder="e.g. AI research paper, GATE topper, robotics winners"
                    className="input-field flex-1 bg-white"
                  />
                  <button type="submit" disabled={aiLoading} className="btn-primary !px-4">
                    <Send className="h-4 w-4" />
                    {aiLoading ? "Finding..." : "Find"}
                  </button>
                </form>

                {aiResult && (
                  <div className="mt-3 space-y-2 rounded-lg bg-white p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-indigo-700">
                        Found {aiResult.results.length} matching I.T. student(s)
                      </span>
                      {aiResult.results.length > 0 && (
                        <button
                          type="button"
                          onClick={addAllSuggested}
                          className="font-semibold text-brand-600 hover:underline"
                        >
                          + Select All Suggested
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Clean Tappable Student Grid */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {branchStudents.map((s) => {
                  const checked = selectedIds.includes(s.student_id);
                  return (
                    <button
                      key={s.student_id}
                      type="button"
                      onClick={() => toggleStudent(s.student_id)}
                      className={`flex items-start justify-between gap-2 rounded-xl border p-3.5 text-left transition ${
                        checked
                          ? "border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-500/30"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900">
                          {s.full_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {s.roll_number} • Yr {s.year_of_study}
                          {s.cgpa != null ? ` • ${s.cgpa.toFixed(2)}` : ""}
                        </div>
                        <div className="mt-1 truncate text-[11px] text-slate-600">
                          {s.skills.slice(0, 3).join(", ")}
                        </div>
                      </div>
                      {checked && (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 pt-5">
            <button type="button" onClick={() => setStep(1)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" onClick={() => setStep(3)} className="btn-primary !px-6 !py-2.5">
              Next: Add Extras
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════ STEP 3: EXTRAS (OPTIONAL) ═══════════════ */}
      {step === 3 && (
        <div className="card mx-auto max-w-3xl space-y-6 p-6 sm:p-8">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Step 3: Optional Messages &amp; Event Photos
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              You can skip this step and generate immediately, or add an HOD message / campus event
              photo pages.
            </p>
          </div>

          <div>
            <label htmlFor="ed-note" className="mb-1.5 block text-sm font-medium text-slate-700">
              Editor&rsquo;s Note (optional)
            </label>
            <textarea
              id="ed-note"
              rows={3}
              value={editorNote}
              onChange={(e) => setEditorNote(e.target.value)}
              placeholder="Leave blank and we'll write a polished introduction automatically..."
              className="input-field"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-sm font-bold text-slate-900">+ Add an Extra Page</div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={extraType}
                onChange={(e) =>
                  setExtraType(e.target.value as "editorial_message" | "event_gallery")
                }
                className="input-field bg-white"
              >
                <option value="editorial_message">Words from HOD / Faculty</option>
                <option value="event_gallery">Event Photo Gallery</option>
              </select>
              <input
                value={extraTitle}
                onChange={(e) => setExtraTitle(e.target.value)}
                placeholder={
                  extraType === "editorial_message"
                    ? "e.g. Words from the HOD"
                    : "e.g. Event — GOONJ 2026"
                }
                className="input-field bg-white"
              />
            </div>

            {extraType === "editorial_message" ? (
              <div className="space-y-2.5">
                <input
                  value={msgAuthor}
                  onChange={(e) => setMsgAuthor(e.target.value)}
                  placeholder="Author name (e.g. Dr. Arvind Sharma)"
                  className="input-field bg-white"
                />
                <textarea
                  rows={2}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Write the message..."
                  className="input-field bg-white"
                />
              </div>
            ) : (
              <div className="space-y-2.5">
                <input
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  placeholder="Date (e.g. March 2026)"
                  className="input-field bg-white"
                />
                <textarea
                  rows={2}
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Short description of the event..."
                  className="input-field bg-white"
                />
                <label className="btn-secondary cursor-pointer">
                  <ImagePlus className="h-4 w-4" />
                  {uploading
                    ? "Uploading..."
                    : `Upload Photo (${uploadedImages.length} attached)`}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={handleQueueExtraPage}
              disabled={!extraTitle.trim()}
              className="btn-secondary"
            >
              <Plus className="h-4 w-4" />
              Add Page to Queue
            </button>

            {queuedPages.length > 0 && (
              <div className="space-y-1.5 pt-2">
                {queuedPages.map((qp) => (
                  <div
                    key={qp.localId}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-800">
                      {qp.title}{" "}
                      <span className="font-normal text-slate-500">
                        ({qp.type === "editorial_message" ? "Message" : "Gallery"})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQueuedPages((prev) => prev.filter((x) => x.localId !== qp.localId))
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-5">
            <button type="button" onClick={() => setStep(2)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button
              type="button"
              disabled={generating}
              onClick={handleGenerate}
              className="btn-primary !px-7 !py-3 text-base shadow"
            >
              <Sparkles className="h-4 w-4" />
              {generating ? "Building Newsletter..." : "Generate Newsletter"}
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════ STEP 4: FULL-WIDTH PREVIEW & EXPORT ═══════════════ */}
      {step === 4 && activeNewsletter && (
        <div className="space-y-5">
          <div className="no-print card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                <ArrowLeft className="h-4 w-4" /> Edit Settings
              </button>
              <button
                type="button"
                onClick={() => setShowPageOrder((v) => !v)}
                className="btn-secondary"
              >
                <Layers className="h-4 w-4" />
                Reorder Pages ({activeNewsletter.pages.length})
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleDownloadHtml} className="btn-secondary">
                <Download className="h-4 w-4" /> HTML
              </button>
              <button onClick={() => window.print()} className="btn-primary !px-5">
                <Printer className="h-4 w-4" /> Save as PDF / Print
              </button>
            </div>
          </div>

          {showPageOrder && (
            <div className="no-print card mx-auto max-w-3xl space-y-1.5 p-4">
              <div className="mb-2 text-xs font-bold text-slate-700">
                Page Order (Contents page auto-updates)
              </div>
              {activeNewsletter.pages.map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                >
                  <span className="truncate">
                    <span className="mr-2 font-mono font-bold text-slate-500">
                      {String(p.page_number || 0).padStart(2, "0")}
                    </span>
                    <span className="font-semibold text-slate-800">{p.title}</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMovePage(idx, -1)}
                      className="rounded p-1 hover:bg-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeNewsletter.pages.length - 1}
                      onClick={() => handleMovePage(idx, 1)}
                      className="rounded p-1 hover:bg-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    {p.type !== "cover" && p.type !== "toc" && (
                      <button
                        type="button"
                        onClick={() => handleDeletePage(p.id)}
                        className="rounded p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mx-auto max-w-4xl">
            <NewsletterPreview newsletter={activeNewsletter} />
          </div>
        </div>
      )}
    </Layout>
  );
}
