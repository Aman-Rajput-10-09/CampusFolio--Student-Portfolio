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
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layout } from "../components/Layout";
import { ApiError, apiRequest } from "../lib/api";
import type { StudioEdition, StudioEditionSummary } from "../types/studio";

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
  const [showAiModal, setShowAiModal] = useState(false);

  // Create modal state
  const [title, setTitle] = useState("I.T. Annual Newsletter 2026–27");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [department, setDepartment] = useState("Information Technology");
  const [themeKey, setThemeKey] = useState("uiet_dark");
  const [topN, setTopN] = useState(6);
  const [prompt, setPrompt] = useState(
    "Generate the Information Technology annual newsletter with cover, contents, about, HOD message, faculty directory, top students, placement statistics with bar and pie charts, and back cover."
  );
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

  const handleCreateWithAi = async (e: React.FormEvent) => {
    e.preventDefault();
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
          prompt,
          top_n: Number(topN),
        }),
      });
      navigate(`/admin/newsletters/studio/${created.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "AI generation failed.");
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
            <Newspaper className="h-3.5 w-3.5" /> AI-Powered Newsletter Design Studio
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Newsletter Editions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Create blank A4 canvases or generate complete institutional editions with AI, charts,
            and live data bindings.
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
            onClick={() => setShowAiModal(true)}
            className="btn-primary !px-5 shadow"
          >
            <Wand2 className="h-4 w-4" />
            Generate with AI
          </button>
        </div>
      </div>

      {error && (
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
            Click <strong>Generate with AI</strong> to build a complete UIET-style publication, or
            start with a blank A4 canvas.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ed) => (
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
      )}

      {/* AI Generation Modal */}
      {showAiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateWithAi}
            className="w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Wand2 className="h-5 w-5 text-brand-600" />
                Generate Newsletter with AI
              </h2>
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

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
                <label className="mb-1 block text-xs font-medium text-slate-700">Department</label>
                <input
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Theme</label>
                <select
                  value={themeKey}
                  onChange={(e) => setThemeKey(e.target.value)}
                  className="input-field"
                >
                  <option value="uiet_dark">UIET Dark (Charcoal &amp; Cyan)</option>
                  <option value="editorial_navy">Editorial Navy &amp; Gold</option>
                  <option value="modern_slate">Modern Slate &amp; Indigo</option>
                  <option value="classic_forest">Classic Forest &amp; Gold</option>
                  <option value="clean_ivory">Clean Ivory Magazine</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Top Students (Overall Score)
                </label>
                <select
                  value={topN}
                  onChange={(e) => setTopN(Number(e.target.value))}
                  className="input-field"
                >
                  {[4, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      Top {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Natural-Language Instructions
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="input-field"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" disabled={creating} className="btn-primary !px-6">
                <Sparkles className="h-4 w-4" />
                {creating ? "Generating..." : "Create & Open Studio"}
              </button>
            </div>
          </form>
        </div>
      )}
    </Layout>
  );
}
