import { Bot, Send, Sparkles } from "lucide-react";
import { useState } from "react";
import { Layout } from "../components/Layout";
import { apiRequest } from "../lib/api";
import type { RagQueryResponse } from "../types";

const SAMPLE_PROMPTS = [
  "Students experienced in FastAPI, RAG, and PyTorch",
  "Robotics or ROS2 autonomous systems projects",
  "Hackathon winners with high CGPA",
];

export function FacultyRagBot() {
  const [query, setQuery] = useState("");
  const [topK, setTopK] = useState(5);
  const [department, setDepartment] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<RagQueryResponse[]>([]);

  const runQuery = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setError("");
    setLoading(true);
    try {
      const res = await apiRequest<RagQueryResponse>("/faculty/rag/query", {
        method: "POST",
        body: JSON.stringify({
          query: trimmed,
          top_k: Number(topK),
          department: department.trim() || null,
          min_cgpa: minCgpa.trim() ? Number(minCgpa) : null,
        }),
      });
      setHistory((prev) => [res, ...prev]);
      setQuery("");
    } catch {
      setError("Search failed. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runQuery(query);
  };

  return (
    <Layout>
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          <Sparkles className="h-3.5 w-3.5" /> Student discovery
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          AI Portfolio Assistant
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Describe a skill or project. The match percentage shows how closely a portfolio fits your search. Read the excerpts to judge the experience.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card mb-6 space-y-3 p-5">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            aria-label="Describe the experience you need" value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Find top students who built RAG systems with FastAPI and PostgreSQL"
            className="input-field flex-1 !py-2.5"
          />
          <button type="submit" disabled={loading || !query.trim()} className="btn-primary !px-5">
            <Send className="h-4 w-4" />
            {loading ? "Searching..." : "Search portfolios"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input
            aria-label="Department" value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Optional department filter"
            className="input-field !w-48 !py-1.5 text-xs"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            max="10"
            aria-label="Minimum CGPA" value={minCgpa}
            onChange={(e) => setMinCgpa(e.target.value)}
            placeholder="Min CGPA"
            className="input-field !w-28 !py-1.5 text-xs"
          />
          <select
            aria-label="Maximum number of results" value={topK}
            onChange={(e) => setTopK(Number(e.target.value))}
            className="input-field !w-28 !py-1.5 text-xs"
          >
            {[3, 5, 10].map((k) => (
              <option key={k} value={k}>
                Top {k}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample} disabled={loading}
              type="button"
              onClick={() => runQuery(sample)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              {sample}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      </form>

      <div className="space-y-6">
        {history.length === 0 ? (
          <div className="card flex flex-col items-center justify-center p-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Bot className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Ready to search</h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Leave filters blank to search across departments and grades. Choose an example above to run it immediately.
            </p>
          </div>
        ) : (
          history.map((item, idx) => (
            <div key={idx} className="card space-y-4 p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Query: {item.query}
              </div>
              <div className="whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-800">
                {item.answer}
              </div>

              {!item.results.length && <p>No matches. Try a broader skill or clear the department and grade filters.</p>}
              {item.results.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                  {item.results.map((r) => (
                    <div
                      key={r.student_id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-slate-900">{r.full_name}</div>
                          <div className="text-xs text-slate-500">
                            {r.department} • Year {r.year_of_study}
                            {r.cgpa != null ? ` • CGPA ${r.cgpa.toFixed(2)}` : ""}
                          </div>
                        </div>
                        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                          {Math.round(r.match_score * 100)}% match
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {r.skills.slice(0, 5).map((sk) => (
                          <span
                            key={sk}
                            className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>

                      <div className="mt-3 space-y-1.5">
                        {r.matched_snippets.map((sn, i) => (
                          <div
                            key={i}
                            className="rounded-md border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"
                          >
                            <span className="mr-1.5 font-semibold uppercase text-slate-500">
                              [{sn.source_type}]
                            </span>
                            {sn.content}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </Layout>
  );
}
