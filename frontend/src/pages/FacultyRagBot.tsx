import {
  Award,
  Bot,
  Code2,
  Cpu,
  GraduationCap,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "../components/Avatar";
import { Layout } from "../components/Layout";
import { formatBatch } from "../lib/batch";
import { apiRequest } from "../lib/api";
import type { RagQueryResponse, RagStudentMatch } from "../types";

interface ChatTurn extends RagQueryResponse {
  id: string;
  department: string | null;
  minCgpa: string | null;
  topK: number;
  createdAt: string;
}

const SAMPLE_PROMPTS = [
  {
    label: "AI & Backend Engineers",
    prompt: "Students experienced in FastAPI, RAG, and PyTorch",
    icon: Code2,
  },
  {
    label: "Robotics & Autonomous",
    prompt: "Robotics or ROS2 autonomous systems projects",
    icon: Cpu,
  },
  {
    label: "Hackathon Standouts",
    prompt: "Hackathon winners with high CGPA",
    icon: Award,
  },
  {
    label: "Research & Publications",
    prompt: "Students with research papers or deep learning publications",
    icon: GraduationCap,
  },
];

function formatSourceLabel(sourceType: string): string {
  return sourceType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getScoreTone(scorePct: number) {
  if (scorePct >= 75) {
    return {
      pill: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
      bar: "bg-emerald-500",
    };
  }
  if (scorePct >= 50) {
    return {
      pill: "bg-brand-50 text-brand-700 ring-brand-200/80",
      bar: "bg-brand-500",
    };
  }
  return {
    pill: "bg-slate-100 text-slate-600 ring-slate-200",
    bar: "bg-slate-400",
  };
}

function MatchCard({ match, rank }: { match: RagStudentMatch; rank: number }) {
  const scorePct = Math.round(match.match_score * 100);
  const tone = getScoreTone(scorePct);

  return (
    <article className="group flex flex-col rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-brand-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="relative shrink-0">
            <Avatar name={match.full_name} src={match.avatar_url} size={42} />
            <span className="absolute -bottom-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              #{rank}
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-slate-900">
              {match.full_name}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {match.department} • {formatBatch(match.batch, match.year_of_study)}
              {match.cgpa != null ? ` • CGPA ${match.cgpa.toFixed(2)}` : ""}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${tone.pill}`}
          >
            {scorePct}% match
          </span>
          <div className="mt-1.5 h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
              style={{ width: `${Math.min(100, Math.max(4, scorePct))}%` }}
            />
          </div>
        </div>
      </div>

      {match.headline && (
        <p className="mt-2.5 line-clamp-1 text-xs font-medium text-slate-700">
          {match.headline}
        </p>
      )}

      {match.skills.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {match.skills.slice(0, 6).map((sk) => (
            <span
              key={sk}
              className="rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {sk}
            </span>
          ))}
          {match.skills.length > 6 && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
              +{match.skills.length - 6}
            </span>
          )}
        </div>
      )}

      {match.matched_snippets.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
          {match.matched_snippets.map((sn, i) => (
            <div
              key={i}
              className="rounded-lg border-l-2 border-brand-400 bg-slate-50/80 px-2.5 py-1.5 text-xs leading-relaxed text-slate-600"
            >
              <span className="mr-1.5 inline-flex items-center rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-slate-200/80">
                {formatSourceLabel(sn.source_type)}
              </span>
              {sn.content}
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export function FacultyRagBot() {
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(5);
  const [department, setDepartment] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<ChatTurn[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const activeFilterCount =
    (department.trim() ? 1 : 0) + (minCgpa.trim() ? 1 : 0) + (topK !== 5 ? 1 : 0);

  useEffect(() => {
    if (history.length > 0 || loading) {
      scrollEndRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
    }
  }, [history.length, loading]);

  const runQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    const dept = department.trim() || null;
    const cgpa = minCgpa.trim() || null;
    const limit = Number(topK);

    setError("");
    setPendingPrompt(trimmed);
    setLoading(true);
    setQuery("");

    try {
      const res = await apiRequest<RagQueryResponse>("/faculty/rag/query", {
        method: "POST",
        body: JSON.stringify({
          query: trimmed,
          top_k: limit,
          department: dept,
          min_cgpa: cgpa ? Number(cgpa) : null,
        }),
      });
      const turn: ChatTurn = {
        ...res,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        department: dept,
        minCgpa: cgpa,
        topK: limit,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setHistory((prev) => [...prev, turn]);
    } catch {
      setError("Search failed. Check your connection and try again.");
      setQuery(trimmed);
    } finally {
      setPendingPrompt("");
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runQuery(query);
  };

  const clearFilters = () => {
    setDepartment("");
    setMinCgpa("");
    setTopK(5);
  };

  return (
    <Layout>
      <section className="flex min-h-[calc(100vh-7.75rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        {/* Compact Assistant Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-slate-900 via-slate-900 to-teal-950 px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
              <Sparkles className="h-5 w-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight sm:text-lg">
                  AI Portfolio Assistant
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] font-medium text-emerald-200 ring-1 ring-emerald-400/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  RAG Search
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Ask in plain English to discover and rank student portfolios with verified excerpts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  setError("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear chat
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Conversation Area */}
        <div className="flex-1 overflow-y-auto bg-slate-50/70 px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-5xl space-y-6">
            {history.length === 0 && !loading ? (
              <div className="flex min-h-[380px] flex-col items-center justify-center py-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-teal-700 text-white shadow-md shadow-brand-900/15">
                  <Bot className="h-7 w-7" />
                </div>
                <h2 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
                  Who are you looking for?
                </h2>
                <p className="mt-1.5 max-w-lg text-sm text-slate-500">
                  Describe skills, project domains, research interests, or achievements. Match percentages reflect semantic fit alongside verified portfolio excerpts.
                </p>

                <div className="mt-7 grid w-full max-w-2xl gap-3 text-left sm:grid-cols-2">
                  {SAMPLE_PROMPTS.map(({ label, prompt, icon: Icon }) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => runQuery(prompt)}
                      className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-brand-300 hover:bg-brand-50/40 hover:shadow"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition group-hover:bg-brand-100 group-hover:text-brand-700">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-900">
                          {label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-slate-500">
                          {prompt}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {history.map((turn) => (
                  <div key={turn.id} className="space-y-4">
                    {/* User Bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-3 text-sm text-white shadow-sm">
                        <p className="leading-relaxed">{turn.query}</p>
                        <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5 text-[10px] text-slate-300">
                          {turn.department && (
                            <span className="rounded bg-white/15 px-1.5 py-0.5">
                              {turn.department}
                            </span>
                          )}
                          {turn.minCgpa && (
                            <span className="rounded bg-white/15 px-1.5 py-0.5">
                              CGPA ≥ {turn.minCgpa}
                            </span>
                          )}
                          <span className="rounded bg-white/15 px-1.5 py-0.5">
                            Top {turn.topK}
                          </span>
                          <span className="text-slate-400">{turn.createdAt}</span>
                        </div>
                      </div>
                    </div>

                    {/* Assistant Response */}
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-700 text-white shadow-sm">
                        <Sparkles className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="rounded-2xl rounded-tl-sm border border-slate-200/90 bg-white px-4 py-3 shadow-sm">
                          <p className="whitespace-pre-line text-sm leading-6 text-slate-800">
                            {turn.answer}
                          </p>
                        </div>

                        {turn.results.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 px-4 py-5 text-center text-sm text-slate-500">
                            No matches found. Try a broader skill description or clear the department and CGPA filters.
                          </div>
                        ) : (
                          <div className="grid gap-3 md:grid-cols-2">
                            {turn.results.map((match, idx) => (
                              <MatchCard
                                key={match.student_id}
                                match={match}
                                rank={idx + 1}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Live Pending State */}
                {loading && (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-3 text-sm text-white shadow-sm">
                        <p className="leading-relaxed">{pendingPrompt}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-700 text-white shadow-sm">
                        <Sparkles className="h-4 w-4 animate-pulse" />
                      </div>
                      <div className="rounded-2xl rounded-tl-sm border border-slate-200/90 bg-white px-4 py-3.5 shadow-sm">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                          <span className="flex gap-1">
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.3s]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500 [animation-delay:-0.15s]" />
                            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-brand-500" />
                          </span>
                          Searching portfolios and ranking top matches...
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={scrollEndRef} />
          </div>
        </div>

        {/* Pinned Composer Footer */}
        <footer className="border-t border-slate-200/90 bg-white px-4 py-3.5 sm:px-6">
          <form onSubmit={handleSubmit} className="mx-auto max-w-5xl space-y-2.5">
            {error && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => setError("")}
                  aria-label="Dismiss error"
                  className="rounded p-0.5 text-rose-500 transition hover:bg-rose-100 hover:text-rose-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-2xl border border-slate-300 bg-slate-50/70 p-1.5 pl-4 shadow-sm transition focus-within:border-brand-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-500/15">
              <input
                aria-label="Describe the experience you need"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Find top students who built RAG systems with FastAPI and PostgreSQL"
                className="w-full bg-transparent py-2 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !query.trim()}
                className="btn-primary shrink-0 !rounded-xl !px-4 !py-2.5"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {loading ? "Searching..." : "Search portfolios"}
                </span>
              </button>
            </div>

            {/* Compact Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters
                </span>
                <input
                  aria-label="Department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Department (optional)"
                  className="input-field !w-44 !rounded-lg !py-1 !text-xs"
                />
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  aria-label="Minimum CGPA"
                  value={minCgpa}
                  onChange={(e) => setMinCgpa(e.target.value)}
                  placeholder="Min CGPA"
                  className="input-field !w-24 !rounded-lg !py-1 !text-xs"
                />
                <select
                  aria-label="Maximum number of results"
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                  className="input-field !w-24 !rounded-lg !py-1 !text-xs"
                >
                  {[3, 5, 10].map((k) => (
                    <option key={k} value={k}>
                      Top {k}
                    </option>
                  ))}
                </select>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset ({activeFilterCount})
                  </button>
                )}
              </div>

              {history.length > 0 && (
                <div className="hidden items-center gap-1.5 lg:flex">
                  {SAMPLE_PROMPTS.slice(0, 2).map((s) => (
                    <button
                      key={s.prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => runQuery(s.prompt)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>
        </footer>
      </section>
    </Layout>
  );
}
