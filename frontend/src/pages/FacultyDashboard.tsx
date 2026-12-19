import { Award, Bot, FolderGit2, GraduationCap, Search, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { Layout } from "../components/Layout";
import { Pagination } from "../components/Pagination";
import { apiRequest } from "../lib/api";
import { BATCH_OPTIONS, formatBatch } from "../lib/batch";
import type { StudentPortfolio, StudentSummary } from "../types";

export function FacultyDashboard() {
  const [searchParams] = useSearchParams();
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [batch, setBatch] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [skill, setSkill] = useState(() => searchParams.get("skill") || "");
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [selected, setSelected] = useState<StudentPortfolio | null>(null);

  useEffect(() => {
    setPage(1);
  }, [q, department, batch, minCgpa, skill]);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (department.trim()) params.set("department", department.trim());
      if (batch) params.set("batch", batch);
      if (minCgpa.trim()) params.set("min_cgpa", minCgpa.trim());
      if (skill.trim()) params.set("skill", skill.trim());
      const res = await apiRequest<StudentSummary[]>(`/faculty/students?${params.toString()}`);
      setStudents(res);
    } finally {
      setLoading(false);
    }
  }, [q, department, batch, minCgpa, skill]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const metrics = useMemo(() => {
    const depts = new Set(students.map((s) => s.department)).size;
    const projects = students.reduce((acc, s) => acc + s.project_count, 0);
    const awards = students.reduce((acc, s) => acc + s.achievement_count, 0);
    return { depts, projects, awards };
  }, [students]);

  const openDetail = async (studentId: string) => {
    const detail = await apiRequest<StudentPortfolio>(`/faculty/students/${studentId}`);
    setSelected(detail);
  };

  const hasFilters = Boolean(q || department || skill || batch || minCgpa);

  return (
    <Layout>
      {/* Faculty Discovery Banner */}
      <section className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f172a] via-[#153e3b] to-brand-900 px-6 py-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">
              <GraduationCap className="h-3.5 w-3.5" /> Faculty Talent Hub
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">Student Directory</h1>
            <p className="mt-0.5 text-sm text-slate-200/90">
              Filter verified portfolios live, or ask the AI bot to rank candidates by experience.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden gap-2 sm:flex">
              {[
                { label: "Students", val: students.length },
                { label: "Branches", val: metrics.depts },
                { label: "Projects", val: metrics.projects },
                { label: "Honors", val: metrics.awards },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-white/10 px-3.5 py-2 text-center backdrop-blur"
                >
                  <div className="text-lg font-extrabold leading-tight">{m.val}</div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-100">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
            <Link
              to="/faculty/rag"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow transition hover:bg-teal-300"
            >
              <Bot className="h-4 w-4" />
              Ask AI Portfolio Bot
            </Link>
          </div>
        </div>
      </section>

      {/* Compact Multi-Facet Filter Bar */}
      <div className="card mb-4 grid gap-2.5 p-3 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            aria-label="Search portfolios"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, project, bio, roll number..."
            className="input-field !pl-9"
          />
        </div>
        <input
          aria-label="Department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Department"
          className="input-field md:col-span-3"
        />
        <input
          aria-label="Skill"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="Skill (e.g. FastAPI)"
          className="input-field md:col-span-2"
        />
        <select
          aria-label="Batch"
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          className="input-field md:col-span-1"
        >
          <option value="">Batch</option>
          {BATCH_OPTIONS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <input
          type="number"
          step="0.1"
          min="0"
          max="10"
          aria-label="Minimum CGPA"
          value={minCgpa}
          onChange={(e) => setMinCgpa(e.target.value)}
          placeholder="Min CGPA"
          className="input-field md:col-span-2"
        />
      </div>

      {hasFilters && (
        <div className="mb-4 flex items-center justify-between text-xs">
          <span className="text-slate-500">Showing {students.length} matching student(s)</span>
          <button
            type="button"
            className="font-semibold text-brand-700 underline"
            onClick={() => {
              setQ("");
              setDepartment("");
              setSkill("");
              setBatch("");
              setMinCgpa("");
            }}
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Balanced 4-Column Responsive Card Grid */}
      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Searching students...</div>
      ) : students.length === 0 ? (
        <div className="card flex flex-col items-center justify-center p-12 text-center">
          <Sparkles className="h-8 w-8 text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">No active students match your filters.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {students.slice((page - 1) * pageSize, page * pageSize).map((s) => (
            <article
              key={s.student_id}
              className="card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start gap-3">
                  <Avatar name={s.full_name} src={s.avatar_url} size={44} />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-bold text-slate-900">{s.full_name}</h3>
                    <p className="truncate text-xs text-slate-500">
                      {s.roll_number} • {formatBatch(s.batch, s.year_of_study)}
                    </p>
                    <p className="truncate text-[11px] font-medium text-brand-700">
                      {s.department}
                    </p>
                  </div>
                  {s.cgpa != null && (
                    <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 ring-1 ring-emerald-600/20">
                      {s.cgpa.toFixed(2)}
                    </span>
                  )}
                </div>

                {s.headline && (
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-700">
                    {s.headline}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-1">
                  {s.skills.slice(0, 4).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700"
                    >
                      {sk}
                    </span>
                  ))}
                  {s.skills.length > 4 && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                      +{s.skills.length - 4}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <FolderGit2 className="h-3.5 w-3.5" /> {s.project_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" /> {s.achievement_count}
                  </span>
                </div>
                <button
                  onClick={() => openDetail(s.student_id)}
                  className="text-xs font-semibold text-brand-700 hover:underline"
                >
                  View Portfolio →
                </button>
              </div>
            </article>
            ))}
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={students.length}
            onPageChange={(next) => { setPage(next); window.scrollTo(0, 0); }}
            className="mt-5"
          />
        </>
      )}

      {/* Upgraded Portfolio Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-4">
                <Avatar name={selected.full_name} src={selected.avatar_url} size={64} />
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{selected.full_name}</h2>
                  <p className="text-sm text-slate-600">
                    {selected.roll_number} • {selected.department} • {formatBatch(selected.batch, selected.year_of_study)}
                    {selected.cgpa != null ? ` • CGPA ${selected.cgpa.toFixed(2)}` : ""}
                  </p>
                  <p className="text-xs text-slate-500">{selected.email}</p>
                </div>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selected.headline && (
              <p className="mt-4 font-semibold text-slate-900">{selected.headline}</p>
            )}
            {selected.bio && <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{selected.bio}</p>}

            <div className="mt-4 flex flex-wrap gap-1.5">
              {selected.skills.map((sk) => (
                <span
                  key={sk}
                  className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700"
                >
                  {sk}
                </span>
              ))}
            </div>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-900">
                  Projects ({selected.projects.length})
                </h3>
                <div className="space-y-2">
                  {selected.projects.map((p) => (
                    <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                      <div className="text-sm font-semibold text-slate-900">{p.title}</div>
                      <p className="mt-1 text-xs text-slate-600">{p.description}</p>
                    </div>
                  ))}
                  {selected.projects.length === 0 && (
                    <p className="text-xs text-slate-500">No projects listed.</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-bold text-slate-900">
                  Achievements ({selected.achievements.length})
                </h3>
                <div className="space-y-2">
                  {selected.achievements.map((a) => (
                    <div key={a.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                      <div className="text-sm font-semibold text-slate-900">{a.title}</div>
                      <p className="mt-1 text-xs text-slate-600">{a.description}</p>
                      {a.image_url && (
                        <img
                          src={a.image_url}
                          alt="Certificate"
                          className="mt-2 h-28 w-full rounded-lg border border-amber-200 object-cover"
                        />
                      )}
                    </div>
                  ))}
                  {selected.achievements.length === 0 && (
                    <p className="text-xs text-slate-500">No achievements listed.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
