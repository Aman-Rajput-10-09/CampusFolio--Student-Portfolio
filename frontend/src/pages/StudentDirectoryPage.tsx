import { Award, ExternalLink, FolderGit2, Github, Linkedin, Search, Users, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { Layout } from "../components/Layout";
import { Pagination } from "../components/Pagination";
import { apiRequest } from "../lib/api";
import { BATCH_OPTIONS, formatBatch } from "../lib/batch";

interface PeerSummary {
  student_id: string;
  full_name: string;
  department: string;
  programme?: string | null;
  year_of_study: number;
  batch?: string | null;
  headline: string;
  skills: string[];
  avatar_url?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  project_count: number;
  achievement_count: number;
}

interface PeerPortfolio extends PeerSummary {
  bio: string;
  projects: {
    id: string;
    title: string;
    description: string;
    tech_stack: string[];
    repo_url?: string | null;
    live_url?: string | null;
  }[];
  achievements: {
    id: string;
    title: string;
    category: string;
    issuer: string;
    description: string;
    achieved_on?: string | null;
  }[];
}

export function StudentDirectoryPage() {
  const [searchParams] = useSearchParams();
  const [peers, setPeers] = useState<PeerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [department, setDepartment] = useState("");
  const [batch, setBatch] = useState("");
  const [skill, setSkill] = useState(() => searchParams.get("skill") || "");
  const [page, setPage] = useState(1);
  const pageSize = 12;
  const [selected, setSelected] = useState<PeerPortfolio | null>(null);

  useEffect(() => {
    setPage(1);
  }, [q, department, batch, skill]);

  const loadPeers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (department.trim()) params.set("department", department.trim());
      if (batch) params.set("batch", batch);
      if (skill.trim()) params.set("skill", skill.trim());
      const data = await apiRequest<PeerSummary[]>(`/students/directory?${params.toString()}`);
      setPeers(data);
    } finally {
      setLoading(false);
    }
  }, [q, department, batch, skill]);

  useEffect(() => {
    loadPeers();
  }, [loadPeers]);

  const departments = useMemo(
    () => Array.from(new Set(peers.map((p) => p.department))).sort(),
    [peers]
  );

  const openPeer = async (studentId: string) => {
    const detail = await apiRequest<PeerPortfolio>(`/students/directory/${studentId}`);
    setSelected(detail);
  };

  const hasFilters = Boolean(q || department || batch || skill);

  return (
    <Layout>
      {/* Compact Hero Banner */}
      <section className="mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-brand-900 via-[#0f3d3e] to-[#134e4a] px-6 py-5 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100">
              <Users className="h-3.5 w-3.5" /> Peer Portfolio Network
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight">Explore Student Portfolios</h1>
            <p className="mt-0.5 text-sm text-teal-100/90">
              Discover projects, skills, and achievements shared by fellow students across campus.
            </p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-xl bg-white/10 px-4 py-2.5 text-center backdrop-blur">
              <div className="text-xl font-extrabold">{peers.length}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-100">
                Students
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-4 py-2.5 text-center backdrop-blur">
              <div className="text-xl font-extrabold">{departments.length}</div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-100">
                Branches
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tight Filter Bar */}
      <div className="card mb-5 grid gap-2.5 p-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            aria-label="Search peers"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, project, skill, or interest..."
            className="input-field !pl-9"
          />
        </div>
        <input
          aria-label="Filter by department"
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          placeholder="Department"
          className="input-field md:col-span-3"
        />
        <input
          aria-label="Filter by skill"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          placeholder="Skill (e.g. React)"
          className="input-field md:col-span-2"
        />
        <select
          aria-label="Filter by batch"
          value={batch}
          onChange={(e) => setBatch(e.target.value)}
          className="input-field md:col-span-2"
        >
          <option value="">All Batches</option>
          {BATCH_OPTIONS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <div className="mb-4 flex items-center justify-between text-xs">
          <span className="text-slate-500">Showing {peers.length} matching student(s)</span>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setDepartment("");
              setBatch("");
              setSkill("");
            }}
            className="font-semibold text-brand-700 hover:underline"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Balanced 4-column Responsive Grid */}
      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading student portfolios...</div>
      ) : peers.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">
          No students match your search yet.
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {peers.slice((page - 1) * pageSize, page * pageSize).map((p) => (
            <article
              key={p.student_id}
              className="card flex flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start gap-3">
                  <Avatar name={p.full_name} src={p.avatar_url} size={44} />
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-bold text-slate-900">{p.full_name}</h2>
                    <p className="truncate text-xs text-slate-500">
                      {p.department} • {formatBatch(p.batch, p.year_of_study)}
                    </p>
                  </div>
                </div>
                {p.headline && (
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-700">
                    {p.headline}
                  </p>
                )}
                {p.skills.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {p.skills.slice(0, 4).map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700"
                      >
                        {sk}
                      </span>
                    ))}
                    {p.skills.length > 4 && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                        +{p.skills.length - 4}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <FolderGit2 className="h-3.5 w-3.5" /> {p.project_count}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5" /> {p.achievement_count}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openPeer(p.student_id)}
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
            totalItems={peers.length}
            onPageChange={(next) => { setPage(next); window.scrollTo(0, 0); }}
            className="mt-5"
          />
        </>
      )}

      {/* Privacy-safe Peer Portfolio Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-4 border-b border-slate-200 pb-4">
              <Avatar name={selected.full_name} src={selected.avatar_url} size={60} />
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-slate-900">{selected.full_name}</h2>
                <p className="text-sm text-slate-600">
                  {selected.department}
                  {selected.programme ? ` • ${selected.programme}` : ""} •{" "}
                  {formatBatch(selected.batch, selected.year_of_study)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  {selected.github_url && (
                    <a
                      href={selected.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 hover:bg-slate-200"
                    >
                      <Github className="h-3.5 w-3.5" /> GitHub
                    </a>
                  )}
                  {selected.linkedin_url && (
                    <a
                      href={selected.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 font-medium text-sky-700 hover:bg-sky-100"
                    >
                      <Linkedin className="h-3.5 w-3.5" /> LinkedIn
                    </a>
                  )}
                  {selected.portfolio_url && (
                    <a
                      href={selected.portfolio_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-700 hover:bg-brand-100"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Portfolio
                    </a>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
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

            {selected.skills.length > 0 && (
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
            )}

            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900">
                Projects ({selected.projects.length})
              </h3>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {selected.projects.map((pr) => (
                  <div key={pr.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <div className="text-sm font-semibold text-slate-900">{pr.title}</div>
                    <p className="mt-1 text-xs text-slate-600">{pr.description}</p>
                    {pr.repo_url && (
                      <a
                        href={pr.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                      >
                        View code <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ))}
                {selected.projects.length === 0 && (
                  <p className="text-xs text-slate-500">No projects listed yet.</p>
                )}
              </div>
            </div>

            <div className="mt-6">
              <h3 className="text-sm font-bold text-slate-900">
                Achievements ({selected.achievements.length})
              </h3>
              <div className="mt-2 space-y-2">
                {selected.achievements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                    <div className="text-sm font-semibold text-slate-900">{a.title}</div>
                    <div className="text-[11px] text-amber-800">
                      {a.category}
                      {a.issuer ? ` • ${a.issuer}` : ""}
                      {a.achieved_on ? ` • ${a.achieved_on}` : ""}
                    </div>
                    {a.description && <p className="mt-1 text-xs text-slate-600">{a.description}</p>}
                  </div>
                ))}
                {selected.achievements.length === 0 && (
                  <p className="text-xs text-slate-500">No achievements listed yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
