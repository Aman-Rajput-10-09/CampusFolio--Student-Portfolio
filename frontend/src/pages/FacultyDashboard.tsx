import { Avatar } from "../components/Avatar";
import { Award, Bot, FolderGit2, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { apiRequest } from "../lib/api";
import type { StudentPortfolio, StudentSummary } from "../types";

export function FacultyDashboard() {
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("");
  const [minCgpa, setMinCgpa] = useState("");
  const [skill, setSkill] = useState("");
  const [selected, setSelected] = useState<StudentPortfolio | null>(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (department.trim()) params.set("department", department.trim());
      if (year) params.set("year_of_study", year);
      if (minCgpa.trim()) params.set("min_cgpa", minCgpa.trim());
      if (skill.trim()) params.set("skill", skill.trim());
      const res = await apiRequest<StudentSummary[]>(`/faculty/students?${params.toString()}`);
      setStudents(res);
    } finally {
      setLoading(false);
    }
  }, [q, department, year, minCgpa, skill]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const openDetail = async (studentId: string) => {
    const detail = await apiRequest<StudentPortfolio>(`/faculty/students/${studentId}`);
    setSelected(detail);
  };

  return (
    <Layout>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Student Directory</h1>
          <p className="mt-1 text-sm text-slate-600">
            Results update as you type. Start with a name or skill and add filters to narrow the list.
          </p>
        </div>
        <Link to="/faculty/rag" className="btn-primary">
          <Bot className="h-4 w-4" />
          Ask AI Portfolio Bot
        </Link>
      </div>

      <div className="card mb-6 grid gap-3 p-4 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            aria-label="Search portfolios" value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, project, bio, roll number..."
            className="input-field !pl-9"
          />
        </div>
        <input
          aria-label="Department" value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Department"
          className="input-field"
        />
        <input
          aria-label="Skill" value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="Skill (e.g. FastAPI)"
          className="input-field"
        />
        <div className="flex gap-2">
          <select aria-label="Year of study" value={year} onChange={(e) => setYear(e.target.value)} className="input-field">
            <option value="">Any Yr</option>
            {[1, 2, 3, 4, 5, 6].map((y) => (
              <option key={y} value={y}>
                Yr {y}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.1"
            min="0"
            max="10"
            aria-label="Minimum CGPA" value={minCgpa}
            onChange={(e) => setMinCgpa(e.target.value)}
            placeholder="Min CGPA"
            className="input-field"
          />
        </div>
      </div>

      {(q || department || skill || year || minCgpa) && <button className="mb-4 text-sm font-semibold text-brand-700 underline"
        onClick={() => { setQ(""); setDepartment(""); setSkill(""); setYear(""); setMinCgpa(""); }}>Clear all filters</button>}
      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Searching students...</div>
      ) : students.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No active students match your filters.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {students.map((s) => (
            <div key={s.student_id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Avatar name={s.full_name} src={s.avatar_url}/>
                  <div className="min-w-0 flex-1 break-words">
                    <h3 className="font-semibold text-slate-900">{s.full_name}</h3>
                    <p className="text-xs text-slate-500">
                      {s.roll_number} • {s.department} • Year {s.year_of_study}
                    </p>
                  </div>
                  {s.cgpa != null && (
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                      {s.cgpa.toFixed(2)}
                    </span>
                  )}
                </div>
                {s.headline && <p className="mt-2.5 text-sm text-slate-700">{s.headline}</p>}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {s.skills.slice(0, 5).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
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
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                >
                  View Portfolio →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <Avatar name={selected.full_name} src={selected.avatar_url} size={60}/>
              <div className="min-w-0 flex-1 break-words">
                <h2 className="text-xl font-bold text-slate-900">{selected.full_name}</h2>
                <p className="text-sm text-slate-600">
                  {selected.roll_number} • {selected.department} • Year {selected.year_of_study}
                  {selected.cgpa != null ? ` • CGPA ${selected.cgpa.toFixed(2)}` : ""}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selected.headline && (
              <p className="mt-4 font-medium text-slate-800">{selected.headline}</p>
            )}
            {selected.bio && <p className="mt-2 text-sm text-slate-600">{selected.bio}</p>}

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

            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Projects ({selected.projects.length})
              </h3>
              <div className="mt-2 space-y-2">
                {selected.projects.map((p) => (
                  <div key={p.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="text-sm font-semibold text-slate-900">{p.title}</div>
                    <p className="mt-0.5 text-xs text-slate-600">{p.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Achievements ({selected.achievements.length})
              </h3>
              <div className="mt-2 space-y-2">
                {selected.achievements.map((a) => (
                  <div key={a.id} className="rounded-lg border border-amber-200 bg-amber-50/40 p-3">
                    <div className="text-sm font-semibold text-slate-900">{a.title}</div>
                    <p className="mt-0.5 text-xs text-slate-600">{a.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
