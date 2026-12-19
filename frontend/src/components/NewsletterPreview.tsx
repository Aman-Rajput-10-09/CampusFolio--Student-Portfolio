import {
  Award,
  Calendar,
  FolderGit2,
  Globe,
  Instagram,
  Mail,
  MapPin,
  Quote,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  NewsletterDetail,
  NewsletterPage,
  NewsletterSnapshotStudent,
} from "../types";

const PALETTES = {
  uiet_dark: {
    pageBg: "#141618",
    surface: "#1c2228",
    surfaceAlt: "#222b33",
    accent: "#c9f0f3",
    accentStrong: "#60bce8",
    accentText: "#c9f0f3",
    text: "#ffffff",
    muted: "#c8d1d9",
    subtle: "#9aa5b1",
    border: "rgba(255,255,255,0.16)",
    pillBg: "#24292e",
    highlightBoxBg: "#c9f0f3",
    highlightBoxText: "#141618",
    calloutBg: "#ffffff",
    calloutText: "#141618",
    charts: ["#c9f0f3", "#60bce8", "#38bdf8", "#818cf8", "#34d399", "#fbbf24"],
  },
  editorial: {
    pageBg: "#0f1e36",
    surface: "#172b4d",
    surfaceAlt: "#1e3a5f",
    accent: "#fde68a",
    accentStrong: "#f59e0b",
    accentText: "#fde68a",
    text: "#ffffff",
    muted: "#e2e8f0",
    subtle: "#94a3b8",
    border: "rgba(255,255,255,0.16)",
    pillBg: "#172b4d",
    highlightBoxBg: "#fde68a",
    highlightBoxText: "#0f1e36",
    calloutBg: "#faf8f4",
    calloutText: "#0f1e36",
    charts: ["#fde68a", "#f59e0b", "#60a5fa", "#34d399", "#f87171", "#c084fc"],
  },
  modern: {
    pageBg: "#0f172a",
    surface: "#1e293b",
    surfaceAlt: "#263348",
    accent: "#a5b4fc",
    accentStrong: "#6366f1",
    accentText: "#c7d2fe",
    text: "#ffffff",
    muted: "#cbd5e1",
    subtle: "#94a3b8",
    border: "rgba(255,255,255,0.16)",
    pillBg: "#1e293b",
    highlightBoxBg: "#a5b4fc",
    highlightBoxText: "#0f172a",
    calloutBg: "#ffffff",
    calloutText: "#0f172a",
    charts: ["#a5b4fc", "#6366f1", "#38bdf8", "#2dd4bf", "#fbbf24", "#fb7185"],
  },
  classic: {
    pageBg: "#11281e",
    surface: "#18392b",
    surfaceAlt: "#1f4a37",
    accent: "#fef08a",
    accentStrong: "#eab308",
    accentText: "#fef08a",
    text: "#ffffff",
    muted: "#e2e8f0",
    subtle: "#9ca3af",
    border: "rgba(255,255,255,0.16)",
    pillBg: "#18392b",
    highlightBoxBg: "#fef08a",
    highlightBoxText: "#11281e",
    calloutBg: "#fcfbf7",
    calloutText: "#11281e",
    charts: ["#fef08a", "#eab308", "#34d399", "#6ee7b7", "#93c5fd", "#fca5a5"],
  },
} as const;

type Palette = (typeof PALETTES)[keyof typeof PALETTES];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function CrestEmblem() {
  return (
    <img
      src="/assets/uiet-logo.png"
      alt="UIET Panjab University Logo"
      className="h-48 w-48 object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)] sm:h-56 sm:w-56"
    />
  );
}

function PageFooter({
  pageNum,
  label,
  palette,
  rightAligned = false,
}: {
  pageNum: number;
  label: string;
  palette: Palette;
  rightAligned?: boolean;
}) {
  const num = String(pageNum).padStart(2, "0");
  return (
    <footer
      className="mt-auto flex items-center gap-3 px-8 py-5 text-[11px] font-medium"
      style={{
        color: palette.muted,
        borderTop: `1px solid ${palette.border}`,
        justifyContent: rightAligned ? "flex-end" : "flex-start",
      }}
    >
      {rightAligned ? (
        <>
          <span className="truncate opacity-80">{label}</span>
          <span className="h-4 w-px bg-white/40" />
          <span className="font-bold text-white">{num}</span>
        </>
      ) : (
        <>
          <span className="font-bold text-white">{num}</span>
          <span className="h-4 w-px bg-white/40" />
          <span className="truncate opacity-80">{label}</span>
        </>
      )}
    </footer>
  );
}

function StudentBadgeCard({
  student,
  index,
  palette,
}: {
  student: NewsletterSnapshotStudent;
  index: number;
  palette: Palette;
}) {
  const bullets: string[] = [];
  student.achievements.slice(0, 3).forEach((a) => {
    bullets.push(`${a.title}${a.issuer ? ` (${a.issuer})` : ""}`);
  });
  student.projects.slice(0, 2).forEach((p) => {
    bullets.push(`Project: ${p.title}${p.description ? ` — ${p.description}` : ""}`);
  });
  if (bullets.length === 0 && student.bio) {
    bullets.push(student.bio);
  }

  return (
    <div
      className="relative rounded-2xl border p-5 sm:p-6"
      style={{ backgroundColor: palette.surface, borderColor: palette.border }}
    >
      <div
        className="pointer-events-none select-none font-uiet text-6xl font-extrabold leading-none sm:text-7xl"
        style={{
          color: palette.accent,
          position: "absolute",
          top: "-18px",
          left: "16px",
          opacity: 0.92,
          textShadow: "0 4px 16px rgba(0,0,0,0.45)",
        }}
      >
        {index}
      </div>

      <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-uiet text-xl font-bold text-white">{student.full_name}</h3>
            {typeof student.overall_score === "number" && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: palette.accentStrong,
                  color: "#ffffff",
                }}
              >
                Score {student.overall_score.toFixed(1)}
              </span>
            )}
            {student.cgpa != null && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                style={{
                  backgroundColor: palette.highlightBoxBg,
                  color: palette.highlightBoxText,
                }}
              >
                CGPA {student.cgpa.toFixed(2)}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs font-medium" style={{ color: palette.subtle }}>
            ({student.roll_number}) • Year {student.year_of_study} • {student.department}
          </p>
          {student.headline && (
            <p className="mt-2 text-sm font-semibold" style={{ color: palette.accentText }}>
              {student.headline}
            </p>
          )}
        </div>
        {student.avatar_url ? (
          <img
            src={student.avatar_url}
            alt={student.full_name}
            className="h-16 w-16 shrink-0 rounded-full border-2 object-cover shadow-lg"
            style={{ borderColor: palette.accent }}
          />
        ) : (
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 text-lg font-extrabold shadow-lg"
            style={{
              borderColor: palette.accent,
              background: `linear-gradient(135deg, ${palette.accentStrong}, #0f2c44)`,
              color: "#ffffff",
            }}
          >
            {initials(student.full_name)}
          </div>
        )}
      </div>

      {student.achievements.some((a) => a.image_url) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {student.achievements
            .filter((a) => a.image_url)
            .slice(0, 2)
            .map((a) => (
              <img
                key={a.id}
                src={a.image_url!}
                alt="Achievement certificate"
                className="h-32 w-full rounded-xl border object-cover shadow"
                style={{ borderColor: palette.border }}
              />
            ))}
        </div>
      )}

      {bullets.length > 0 && (
        <ul className="mt-4 space-y-1.5 text-xs leading-5" style={{ color: palette.muted }}>
          {bullets.slice(0, 4).map((b, i) => (
            <li key={i} className="flex items-start gap-2">
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: palette.accent }}
              />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}

      {student.skills.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {student.skills.slice(0, 6).map((sk) => (
            <span
              key={sk}
              className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
              style={{
                borderColor: palette.border,
                color: palette.accentText,
                backgroundColor: "rgba(255,255,255,0.04)",
              }}
            >
              {sk}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function renderDynamicPage(
  page: NewsletterPage,
  newsletter: NewsletterDetail,
  palette: Palette
) {
  const editionLabel =
    newsletter.scope === "college"
      ? "Whole College Edition"
      : `${newsletter.department} Department`;
  const pnum = page.page_number ?? 0;

  switch (page.type) {
    case "cover":
      return (
        <section
          key={page.id}
          className="newsletter-page relative flex min-h-[760px] flex-col justify-between overflow-hidden rounded-2xl shadow-2xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div
            className="pointer-events-none absolute -right-24 -top-28 h-[520px] w-[520px] rounded-full opacity-95"
            style={{
              background: `linear-gradient(150deg, ${palette.accent} 0%, ${palette.accentStrong} 100%)`,
            }}
          />
          <div className="uiet-stripes-v pointer-events-none absolute right-6 top-0 h-44 w-44 rounded-full opacity-80" />
          <div className="absolute right-8 top-8 z-10 flex h-20 w-20 items-center justify-center rounded-full bg-white p-1 shadow-lg">
            <img
              src="/assets/pu-seal.png"
              alt="Panjab University Seal"
              className="h-full w-full rounded-full object-contain"
            />
          </div>
          <div
            className="pointer-events-none absolute -left-5 top-40 h-14 w-10 rounded-full"
            style={{ backgroundColor: palette.accentStrong }}
          />
          <div className="uiet-stripes-h pointer-events-none absolute -right-10 top-[340px] h-32 w-32 rounded-full opacity-75" />
          <div
            className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full opacity-90"
            style={{
              background: `linear-gradient(135deg, ${palette.accent}, ${palette.accentStrong})`,
            }}
          />
          <div className="relative z-10 flex flex-col items-center px-8 pt-24 sm:pt-28">
            <CrestEmblem />
            <div
              className="mt-4 rounded-full border px-4 py-1 text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{
                backgroundColor: "rgba(20, 22, 24, 0.72)",
                borderColor: palette.accent,
                color: palette.accent,
              }}
            >
              {editionLabel}
            </div>
          </div>
          <div className="relative z-10 px-8 pb-12 pt-10 sm:px-12">
            <h1 className="max-w-xl text-5xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-6xl">
              {page.title || newsletter.title}
            </h1>
            <p
              className="mt-4 text-xl font-bold tracking-tight sm:text-2xl"
              style={{ color: palette.accentText }}
            >
              Academic Year : {newsletter.academic_year}
            </p>
            <p className="mt-3 max-w-lg text-sm leading-6" style={{ color: palette.muted }}>
              {page.data?.subtitle || newsletter.subtitle}
            </p>
            <div className="mt-7 space-y-1.5 text-xs" style={{ color: palette.muted }}>
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" style={{ color: palette.accent }} />
                <span>editorial@campusfolio.edu</span>
              </div>
              <div className="flex items-center gap-2">
                <Instagram className="h-3.5 w-3.5" style={{ color: palette.accentStrong }} />
                <span>@campusfolio_official</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-rose-400" />
                <span>
                  {newsletter.scope === "college"
                    ? "All Departments • Verified Student Publication"
                    : `Department of ${newsletter.department} • Annual Publication`}
                </span>
              </div>
            </div>
          </div>
        </section>
      );

    case "toc": {
      const entries: { title: string; page: string; type?: string }[] =
        page.data?.entries || [];
      const stats = page.data?.stats || newsletter.snapshot.stats;
      return (
        <section
          key={page.id}
          className="newsletter-page relative flex min-h-[680px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div
            className="pointer-events-none absolute -right-24 top-10 h-[520px] w-[520px] rounded-full opacity-35"
            style={{ backgroundColor: palette.surfaceAlt }}
          />
          <div className="uiet-stripes-h pointer-events-none absolute -right-10 bottom-20 h-32 w-32 rounded-full opacity-35" />
          <div className="relative z-10 px-8 pb-10 pt-12 sm:px-12">
            <h2
              className="text-4xl font-extrabold tracking-tight sm:text-5xl"
              style={{ color: palette.accent }}
            >
              Contents.
            </h2>
            <div className={`mt-8 grid gap-x-8 gap-y-2.5 sm:grid-cols-2 ${entries.length > 16 ? "lg:grid-cols-3" : ""}`}>
              {entries.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="flex items-start justify-between gap-3 border-b pb-2"
                  style={{ borderColor: palette.border }}
                >
                  <div className="text-xs font-medium text-white/95 sm:text-sm">
                    {item.title}
                  </div>
                  <div className="text-base font-extrabold leading-none text-white">
                    {item.page}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Students", value: stats.student_count },
                { label: "Projects", value: stats.project_count },
                { label: "Total Pages", value: newsletter.pages.length },
              ].map((k) => (
                <div
                  key={k.label}
                  className="flex flex-col items-center justify-center rounded-full border-4 p-5 text-center shadow-lg"
                  style={{ borderColor: palette.accent, backgroundColor: palette.surface }}
                >
                  <div className="text-3xl font-extrabold" style={{ color: palette.accent }}>
                    {k.value}
                  </div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/80">
                    {k.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <PageFooter pageNum={0} label="Table of Contents • Auto-numbered" palette={palette} />
        </section>
      );
    }

    case "about": {
      const stats = page.data?.stats || newsletter.snapshot.stats;
      return (
        <section
          key={page.id}
          className="newsletter-page relative flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="absolute bottom-14 left-6 top-0 w-3 bg-white sm:left-8 sm:w-4" />
          <div className="relative z-10 flex-1 pl-14 pr-8 pt-10 sm:pl-20 sm:pr-12">
            <div
              className="text-right text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: palette.accent }}
            >
              {editionLabel} • {newsletter.academic_year}
            </div>
            <h2 className="mt-1 flex flex-wrap items-center gap-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
              <span className="text-white">ABOUT</span>
              <span
                className="px-4 py-1"
                style={{
                  backgroundColor: palette.highlightBoxBg,
                  color: palette.highlightBoxText,
                }}
              >
                {newsletter.scope === "college"
                  ? "CAMPUS"
                  : (newsletter.department || "DEPT").slice(0, 12).toUpperCase()}
              </span>
            </h2>
            <div className="mt-5 space-y-1">
              <div className="h-[3px] w-full bg-white" />
              <div className="h-[1px] w-full bg-white/70" />
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                  Editor&rsquo;s Message
                </h3>
                <p className="mt-2 text-xs leading-6" style={{ color: palette.muted }}>
                  {page.data?.editor_note || newsletter.editor_note}
                </p>
              </div>
              <div className="sm:border-l-2 sm:border-white sm:pl-6">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                  Fostering All-Round Growth
                </h3>
                <p className="mt-2 text-xs leading-6" style={{ color: palette.muted }}>
                  Across {stats.department_count} department{stats.department_count === 1 ? "" : "s"},
                  students built {stats.project_count} technical project
                  {stats.project_count === 1 ? "" : "s"} and earned {stats.achievement_count}{" "}
                  recognition{stats.achievement_count === 1 ? "" : "s"} with an average CGPA of{" "}
                  {stats.avg_cgpa != null ? stats.avg_cgpa.toFixed(2) : "—"}.
                </p>
              </div>
            </div>
            <div
              className="mt-8 grid grid-cols-2 gap-3 rounded-xl border p-4 sm:grid-cols-4"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
            >
              {[
                { label: "Students", value: stats.student_count },
                { label: "Projects", value: stats.project_count },
                { label: "Honors", value: stats.achievement_count },
                {
                  label: "Avg CGPA",
                  value: stats.avg_cgpa != null ? stats.avg_cgpa.toFixed(2) : "—",
                },
              ].map((k) => (
                <div key={k.label} className="text-center">
                  <div className="text-2xl font-extrabold" style={{ color: palette.accent }}>
                    {k.value}
                  </div>
                  <div
                    className="text-[10px] font-bold uppercase tracking-widest"
                    style={{ color: palette.subtle }}
                  >
                    {k.label}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <div
                  className="text-2xl font-extrabold leading-tight tracking-tight"
                  style={{ color: palette.accent }}
                >
                  BUILDING VERIFIED TALENT FOR TOMORROW&rsquo;S TECHNOLOGY
                </div>
              </div>
              <div
                className="flex flex-col justify-center rounded-lg p-5 sm:col-span-5"
                style={{ backgroundColor: palette.calloutBg, color: palette.calloutText }}
              >
                <div className="text-lg font-extrabold leading-snug tracking-wide">
                  CULTIVATING
                  <br />
                  INNOVATION
                  <br />
                  AND
                  <br />
                  RESILIENCE
                </div>
              </div>
            </div>
          </div>
          <PageFooter pageNum={pnum} label="editorial@campusfolio.edu" palette={palette} />
        </section>
      );
    }

    case "chart_stats": {
      const deptPie: { name: string; value: number }[] = page.data?.dept_pie || [];
      const cgpaPie: { name: string; value: number }[] = page.data?.cgpa_pie || [];
      const deptBar: { name: string; projects: number; honors: number }[] =
        page.data?.dept_bar || [];
      const skillsBar: { name: string; count: number }[] = page.data?.skills_bar || [];

      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[740px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-8 pt-10 sm:px-10">
            <div className="mb-8 text-center">
              <div
                className="inline-flex items-center gap-2 rounded-2xl border px-7 py-2.5"
                style={{ backgroundColor: palette.pillBg, borderColor: palette.border }}
              >
                <h2 className="text-2xl font-extrabold tracking-tight text-white">
                  {page.title || "Cohort Analytics & Insights"}
                </h2>
              </div>
              <div
                className="mt-2 text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: palette.accent }}
              >
                Visual Data Snapshot • Generated by Data &amp; Chart Agent
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* Department Distribution Pie Chart */}
              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-white">
                  Students by Department
                </h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deptPie}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={42}
                        outerRadius={72}
                        paddingAngle={3}
                        isAnimationActive={false}
                      >
                        {deptPie.map((_, i) => (
                          <Cell key={i} fill={palette.charts[i % palette.charts.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 10, color: "#cbd5e1" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* CGPA Distribution Pie Chart */}
              <div
                className="rounded-xl border p-4"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-white">
                  CGPA Distribution
                </h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={cgpaPie}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={42}
                        outerRadius={72}
                        paddingAngle={3}
                        isAnimationActive={false}
                      >
                        {cgpaPie.map((_, i) => (
                          <Cell key={i} fill={palette.charts[(i + 2) % palette.charts.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 10, color: "#cbd5e1" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Projects & Honors by Dept Bar Chart */}
              <div
                className="rounded-xl border p-4 md:col-span-2"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-white">
                  Projects &amp; Honors by Department
                </h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={deptBar}>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                      <XAxis dataKey="name" stroke="#cbd5e1" tick={{ fontSize: 10 }} />
                      <YAxis stroke="#cbd5e1" tick={{ fontSize: 10 }} allowDecimals={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                      <Bar dataKey="projects" fill={palette.accent} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="honors" fill={palette.accentStrong} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Top Skills Bar Chart */}
              {skillsBar.length > 0 && (
                <div
                  className="rounded-xl border p-4 md:col-span-2"
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                >
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-white">
                    Top Defining Skills
                  </h3>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={skillsBar}>
                        <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                        <XAxis dataKey="name" stroke="#cbd5e1" tick={{ fontSize: 10 }} />
                        <YAxis stroke="#cbd5e1" tick={{ fontSize: 10 }} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="count" fill={palette.accentStrong} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </div>
          <PageFooter
            pageNum={pnum}
            label={`${editionLabel} | Analytics`}
            palette={palette}
            rightAligned
          />
        </section>
      );
    }

    case "spotlight": {
      const spotlight: NewsletterSnapshotStudent | undefined =
        page.data?.student || newsletter.snapshot.spotlight || undefined;
      if (!spotlight) return null;
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="grid flex-1 gap-8 px-8 pb-8 pt-12 sm:grid-cols-12 sm:px-12">
            <div className="flex flex-col justify-between sm:col-span-5">
              <div>
                <h2 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-white">
                  Student
                  <br />
                  Spotlight
                </h2>
                <h3 className="mt-6 text-xl font-bold leading-snug" style={{ color: palette.accent }}>
                  {spotlight.projects[0]?.title || spotlight.headline || spotlight.full_name}
                </h3>
                <div className="mt-6 space-y-3 text-xs">
                  <div>
                    <div className="font-bold text-white">Featured Student :</div>
                    <div style={{ color: palette.muted }}>
                      {spotlight.full_name} ({spotlight.roll_number})
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-white">Department &amp; Year :</div>
                    <div style={{ color: palette.muted }}>
                      {spotlight.department} • Year {spotlight.year_of_study}
                    </div>
                  </div>
                  {spotlight.cgpa != null && (
                    <div>
                      <div className="font-bold text-white">Academic Standing :</div>
                      <div style={{ color: palette.muted }}>
                        CGPA {spotlight.cgpa.toFixed(2)} / 10.00
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-8 border-t border-white/60 pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-white text-slate-900 shadow">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div className="text-[11px]" style={{ color: palette.muted }}>
                    <div className="font-semibold text-white">Verified Portfolio</div>
                    <div>{spotlight.email}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:col-span-7">
              <div className="flex justify-end">
                {spotlight.avatar_url ? (
                  <img
                    src={spotlight.avatar_url}
                    alt={spotlight.full_name}
                    className="h-36 w-36 rounded-full border-4 object-cover shadow-2xl sm:h-44 sm:w-44"
                    style={{ borderColor: palette.accent }}
                  />
                ) : (
                  <div
                    className="flex h-36 w-36 items-center justify-center rounded-full border-4 text-4xl font-extrabold shadow-2xl sm:h-44 sm:w-44"
                    style={{
                      borderColor: palette.accent,
                      background: `radial-gradient(circle at 30% 30%, ${palette.accentStrong}, #0b2236)`,
                      color: "#ffffff",
                    }}
                  >
                    {initials(spotlight.full_name)}
                  </div>
                )}
              </div>
              <div className="mt-8">
                <h4 className="text-right text-2xl font-bold text-white">Abstract</h4>
                <p
                  className="mt-4 text-justify text-xs leading-6 sm:text-[13px]"
                  style={{ color: palette.muted }}
                >
                  {spotlight.bio ||
                    spotlight.resume_summary ||
                    "Recognized for outstanding academic rigor and innovation."}
                </p>
                {spotlight.projects[0] && (
                  <div
                    className="mt-5 rounded-xl border p-4"
                    style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                      <FolderGit2 className="h-4 w-4" style={{ color: palette.accent }} />
                      Featured Project
                    </div>
                    <p className="mt-1.5 text-xs leading-5" style={{ color: palette.muted }}>
                      {spotlight.projects[0].description}
                    </p>
                  </div>
                )}
                {spotlight.achievements[0] && (
                  <div
                    className="mt-3 rounded-xl border p-4"
                    style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
                      <Award className="h-4 w-4" style={{ color: palette.accent }} />
                      Highlighted Achievement
                    </div>
                    <p className="mt-1.5 text-xs leading-5" style={{ color: palette.muted }}>
                      {spotlight.achievements[0].title}
                      {spotlight.achievements[0].description
                        ? ` — ${spotlight.achievements[0].description}`
                        : ""}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <PageFooter
            pageNum={pnum}
            label={`${editionLabel} | Spotlight`}
            palette={palette}
            rightAligned
          />
        </section>
      );
    }

    case "achievement_page": {
      const students: NewsletterSnapshotStudent[] = page.data?.students || [];
      const offset: number = page.data?.student_offset || 0;
      const deptName: string = page.data?.department || page.title;
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-10 pt-10 sm:px-12">
            <div className="mb-10 flex flex-col items-center text-center">
              <div
                className="inline-flex items-center gap-3 rounded-2xl border px-8 py-3 shadow-lg"
                style={{ backgroundColor: palette.pillBg, borderColor: palette.border }}
              >
                <Globe className="h-5 w-5" style={{ color: palette.accent }} />
                <h2 className="text-2xl font-extrabold tracking-tight text-white">{page.title}</h2>
              </div>
              <div
                className="mt-2.5 text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: palette.accent }}
              >
                Curricular Achievements &amp; Student Portfolios
              </div>
            </div>
            <div className="space-y-8">
              {students.map((s, sIdx) => (
                <StudentBadgeCard
                  key={s.student_id}
                  student={s}
                  index={offset + sIdx + 1}
                  palette={palette}
                />
              ))}
            </div>
          </div>
          <PageFooter
            pageNum={pnum}
            label={`${deptName} | CampusFolio`}
            palette={palette}
            rightAligned
          />
        </section>
      );
    }

    case "editorial_message": {
      const author = page.data?.author || "Editorial Board";
      const role = page.data?.role || "Faculty Lead";
      const body = page.data?.body || "";
      const imageUrl = page.data?.image_url as string | undefined;
      return (
        <section
          key={page.id}
          className="newsletter-page relative flex min-h-[680px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="absolute bottom-14 left-6 top-0 w-3 bg-white sm:left-8 sm:w-4" />
          <div className="relative z-10 flex-1 pl-14 pr-8 pt-12 sm:pl-20 sm:pr-12">
            <div
              className="text-xs font-bold uppercase tracking-[0.2em]"
              style={{ color: palette.accent }}
            >
              Leadership Message
            </div>
            <h2 className="mt-2 text-4xl font-extrabold tracking-tight text-white">
              {page.title}
            </h2>
            <div className="mt-8 flex items-center gap-4">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={author}
                  className="h-20 w-20 rounded-full border-2 object-cover"
                  style={{ borderColor: palette.accent }}
                />
              ) : (
                <div
                  className="flex h-20 w-20 items-center justify-center rounded-full border-2 text-2xl font-extrabold"
                  style={{
                    borderColor: palette.accent,
                    backgroundColor: palette.surface,
                    color: palette.accent,
                  }}
                >
                  {initials(author)}
                </div>
              )}
              <div>
                <div className="text-lg font-bold text-white">{author}</div>
                <div className="text-xs font-medium" style={{ color: palette.accent }}>
                  {role}
                </div>
              </div>
            </div>
            <div
              className="mt-8 rounded-2xl border p-7"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
            >
              <Quote className="h-7 w-7 opacity-60" style={{ color: palette.accent }} />
              <p
                className="mt-4 whitespace-pre-line text-sm leading-7 sm:text-[15px]"
                style={{ color: palette.muted }}
              >
                {body}
              </p>
            </div>
          </div>
          <PageFooter pageNum={pnum} label={`${editionLabel} | Message`} palette={palette} />
        </section>
      );
    }

    case "event_gallery": {
      const images: { url: string; caption?: string }[] = page.data?.images || [];
      const eventDate = page.data?.date || "";
      const description = page.data?.description || "";
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-8 pt-10 sm:px-12">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4" style={{ borderColor: palette.border }}>
              <div>
                <div
                  className="text-[11px] font-bold uppercase tracking-[0.2em]"
                  style={{ color: palette.accent }}
                >
                  Campus Event Highlights
                </div>
                <h2 className="mt-1 text-3xl font-extrabold text-white">{page.title}</h2>
              </div>
              {eventDate && (
                <div
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs"
                  style={{ borderColor: palette.border, color: palette.accent }}
                >
                  <Calendar className="h-3.5 w-3.5" /> {eventDate}
                </div>
              )}
            </div>
            {description && (
              <p className="mt-4 text-xs leading-6 sm:text-sm" style={{ color: palette.muted }}>
                {description}
              </p>
            )}
            {images.length > 0 ? (
              <div
                className={`mt-6 grid gap-4 ${
                  images.length === 1 ? "grid-cols-1" : "sm:grid-cols-2"
                }`}
              >
                {images.map((img, i) => (
                  <figure
                    key={i}
                    className="overflow-hidden rounded-xl border"
                    style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                  >
                    <img
                      src={img.url}
                      alt={img.caption || `Event photo ${i + 1}`}
                      className="h-56 w-full object-cover"
                    />
                    {img.caption && (
                      <figcaption
                        className="px-3 py-2 text-[11px]"
                        style={{ color: palette.muted }}
                      >
                        {img.caption}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            ) : (
              <div
                className="mt-6 rounded-xl border border-dashed p-10 text-center text-xs"
                style={{ borderColor: palette.border, color: palette.subtle }}
              >
                No event photos attached yet. Upload images from the studio panel.
              </div>
            )}
          </div>
          <PageFooter
            pageNum={pnum}
            label={`${page.title} | Event Gallery`}
            palette={palette}
            rightAligned
          />
        </section>
      );
    }

    case "faculty_directory": {
      const groups: { role: string; members: string[] }[] = page.data?.groups || [];
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-8 pt-10 sm:px-12">
            <h2 className="text-4xl font-extrabold tracking-tight text-white">{page.title}</h2>
            <div className="mt-2 h-[3px] w-24" style={{ backgroundColor: palette.accent }} />
            <div className="mt-7 space-y-5">
              {groups.map((g) => (
                <div
                  key={g.role}
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                >
                  <div
                    className="mb-2.5 text-xs font-bold uppercase tracking-[0.18em]"
                    style={{ color: palette.accent }}
                  >
                    {g.role}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {g.members.map((m) => (
                      <div
                        key={m}
                        className="flex items-center gap-2.5 rounded-lg bg-white/5 px-3 py-2 text-xs font-medium text-white"
                      >
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                          style={{ backgroundColor: palette.highlightBoxBg, color: palette.highlightBoxText }}
                        >
                          {initials(m.split("—")[0])}
                        </span>
                        <span className="truncate">{m}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <PageFooter pageNum={pnum} label={`${editionLabel} | Faculty`} palette={palette} rightAligned />
        </section>
      );
    }

    case "student_publication": {
      const d = page.data || {};
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="grid flex-1 gap-8 px-8 pb-8 pt-12 sm:grid-cols-12 sm:px-12">
            <div className="flex flex-col justify-between sm:col-span-5">
              <div>
                <h2 className="text-4xl font-extrabold leading-[1.05] text-white">
                  Student
                  <br />
                  Publication
                </h2>
                <h3 className="mt-5 text-lg font-bold leading-snug" style={{ color: palette.accent }}>
                  {d.paper_title}
                </h3>
                <div className="mt-6 space-y-2.5 text-xs">
                  <div>
                    <div className="font-bold text-white">Co-Authored By :</div>
                    <div style={{ color: palette.muted }}>
                      {d.author} {d.roll ? `(${d.roll})` : ""}
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-white">{d.venue_label || "Journal"} :</div>
                    <div style={{ color: palette.muted }}>{d.venue}</div>
                  </div>
                  <div>
                    <div className="font-bold text-white">Year of Publication :</div>
                    <div style={{ color: palette.muted }}>{d.published_on}</div>
                  </div>
                  <div>
                    <div className="font-bold text-white">Publisher :</div>
                    <div style={{ color: palette.accent }}>{d.publisher}</div>
                  </div>
                </div>
              </div>
              <div className="mt-6 border-t border-white/40 pt-3 text-[11px]" style={{ color: palette.muted }}>
                Verified Student Publication • UIET I.T.
              </div>
            </div>
            <div className="flex flex-col sm:col-span-7">
              <div className="flex justify-end">
                {d.avatar_url ? (
                  <img
                    src={d.avatar_url}
                    alt={d.author || "Author"}
                    className="h-32 w-32 rounded-full border-4 object-cover shadow-xl"
                    style={{ borderColor: palette.accent }}
                  />
                ) : (
                  <div
                    className="flex h-32 w-32 items-center justify-center rounded-full border-4 text-3xl font-extrabold shadow-xl"
                    style={{
                      borderColor: palette.accent,
                      background: `radial-gradient(circle at 30% 30%, ${palette.accentStrong}, #0b2236)`,
                    }}
                  >
                    {initials(d.author || "IT")}
                  </div>
                )}
              </div>
              <div className="mt-8">
                <h4 className="text-right text-2xl font-bold text-white">Abstract</h4>
                <p className="mt-4 text-justify text-xs leading-6 sm:text-[13px]" style={{ color: palette.muted }}>
                  {d.abstract}
                </p>
              </div>
            </div>
          </div>
          <PageFooter pageNum={pnum} label={`${editionLabel} | Publications`} palette={palette} rightAligned />
        </section>
      );
    }

    case "doctoral_achievement": {
      const d = page.data || {};
      const pubs: string[] = d.publications || [];
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-8 pt-10 sm:px-12">
            <div className="text-xs font-bold uppercase tracking-[0.22em]" style={{ color: palette.accent }}>
              Doctoral Achievements
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-extrabold text-white">{d.name}</h2>
                <p className="mt-1 text-xs font-semibold" style={{ color: palette.accent }}>
                  {d.post} • Completed {d.completed}
                </p>
                <p className="mt-0.5 text-xs" style={{ color: palette.subtle }}>
                  Domain: {d.domain}
                </p>
              </div>
              {d.avatar_url ? (
                <img
                  src={d.avatar_url}
                  alt={d.name || "Scholar"}
                  className="h-20 w-20 rounded-full border-2 object-cover"
                  style={{ borderColor: palette.accent }}
                />
              ) : (
                <div
                  className="flex h-20 w-20 items-center justify-center rounded-full border-2 text-2xl font-extrabold"
                  style={{ borderColor: palette.accent, backgroundColor: palette.surface, color: palette.accent }}
                >
                  {initials(d.name || "DR")}
                </div>
              )}
            </div>
            <p className="mt-5 text-xs leading-6 sm:text-sm" style={{ color: palette.muted }}>
              {d.bio}
            </p>
            <div
              className="mt-6 rounded-xl border p-5"
              style={{ backgroundColor: palette.surface, borderColor: palette.border }}
            >
              <div className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
                Selected Research Publications
              </div>
              <ol className="list-decimal space-y-2 pl-5 text-xs leading-5" style={{ color: palette.muted }}>
                {pubs.map((pub, i) => (
                  <li key={i}>{pub}</li>
                ))}
              </ol>
            </div>
          </div>
          <PageFooter pageNum={pnum} label={`${editionLabel} | Doctoral`} palette={palette} rightAligned />
        </section>
      );
    }

    case "placement_stats": {
      const d = page.data || {};
      if (d.mode === "trend") {
        const rows = d.packages_by_year || [];
        return (
          <section
            key={page.id}
            className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
            style={{ backgroundColor: palette.pageBg, color: palette.text }}
          >
            <div className="flex-1 px-8 pb-8 pt-10 sm:px-12">
              <div className="mb-6 text-center">
                <h2 className="text-3xl font-extrabold text-white">Placement Statistics</h2>
                <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: palette.accent }}>
                  Annual Placement Packages (LPA) • 2019–2025
                </p>
              </div>
              <div
                className="rounded-xl border p-5"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
              >
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={rows}>
                      <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                      <XAxis dataKey="year" stroke="#cbd5e1" tick={{ fontSize: 11 }} />
                      <YAxis stroke="#cbd5e1" tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="on_campus" name="Max On-Campus (LPA)" fill={palette.accent} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="off_campus" name="Max Off-Campus (LPA)" fill={palette.accentStrong} radius={[4, 4, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="avg" name="Avg Package (LPA)" fill="#34d399" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <PageFooter pageNum={pnum} label={`${editionLabel} | Placements`} palette={palette} rightAligned />
          </section>
        );
      }

      const offersPie: { name: string; value: number }[] = d.offers_pie || [];
      const placedPie: { name: string; value: number }[] = d.placed_pie || [];
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-8 pt-10 sm:px-12">
            <div className="mb-6 text-center">
              <h2 className="text-3xl font-extrabold text-white">Placement Statistics</h2>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: palette.accent }}>
                Highlights &amp; Gender Breakdown
              </p>
            </div>
            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Highest Package", value: d.highest_package || "24.00 LPA" },
                { label: "Average Package", value: d.avg_package || "9.14 LPA" },
                { label: "Students Placed", value: `${d.placement_percent ?? 67}%` },
              ].map((k) => (
                <div
                  key={k.label}
                  className="rounded-xl border p-5 text-center"
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                >
                  <div className="text-3xl font-extrabold" style={{ color: palette.accent }}>
                    {k.value}
                  </div>
                  <div className="mt-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: palette.subtle }}>
                    {k.label}
                  </div>
                </div>
              ))}
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border p-4" style={{ backgroundColor: palette.surface, borderColor: palette.border }}>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-white">No. of Offers</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={offersPie} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} isAnimationActive={false}>
                        {offersPie.map((_, i) => (
                          <Cell key={i} fill={palette.charts[i % palette.charts.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="rounded-xl border p-4" style={{ backgroundColor: palette.surface, borderColor: palette.border }}>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-white">No. of Students Placed</h3>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={placedPie} dataKey="value" nameKey="name" innerRadius={42} outerRadius={72} isAnimationActive={false}>
                        {placedPie.map((_, i) => (
                          <Cell key={i} fill={palette.charts[(i + 2) % palette.charts.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
          <PageFooter pageNum={pnum} label={`${editionLabel} | Placements`} palette={palette} rightAligned />
        </section>
      );
    }

    case "event_contributions": {
      const members: { name: string; roll?: string; role?: string; note?: string }[] =
        page.data?.members || [];
      return (
        <section
          key={page.id}
          className="newsletter-page flex min-h-[680px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-8 pt-10 sm:px-12">
            <div className="mb-6">
              <div className="text-xs font-bold uppercase tracking-[0.2em]" style={{ color: palette.accent }}>
                {page.data?.subtitle || "Student Contributions"}
              </div>
              <h2 className="mt-1 text-3xl font-extrabold text-white">{page.title}</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {members.map((m, i) => (
                <div
                  key={`${m.name}-${i}`}
                  className="rounded-xl border p-4"
                  style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
                      style={{ backgroundColor: palette.highlightBoxBg, color: palette.highlightBoxText }}
                    >
                      {initials(m.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">{m.name}</div>
                      <div className="text-[11px]" style={{ color: palette.accent }}>
                        {m.role} {m.roll ? `• ${m.roll}` : ""}
                      </div>
                    </div>
                  </div>
                  {m.note && (
                    <p className="mt-3 text-xs leading-5" style={{ color: palette.muted }}>
                      {m.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
          <PageFooter pageNum={pnum} label={`${editionLabel} | Contributions`} palette={palette} rightAligned />
        </section>
      );
    }

    case "back_cover":
      return (
        <section
          key={page.id}
          className="newsletter-page relative flex min-h-[560px] flex-col items-center justify-center overflow-hidden rounded-2xl px-8 py-16 text-center shadow-2xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="uiet-stripes-h pointer-events-none absolute -left-12 bottom-10 h-32 w-32 rounded-full opacity-40" />
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25"
            style={{ backgroundColor: palette.accentStrong }}
          />
          <CrestEmblem />
          <h2 className="mt-6 text-3xl font-extrabold tracking-tight text-white">
            {newsletter.title}
          </h2>
          <p className="mt-2 text-sm font-semibold" style={{ color: palette.accent }}>
            Academic Year : {newsletter.academic_year} • {editionLabel}
          </p>
          <p className="mt-4 max-w-md text-xs leading-6" style={{ color: palette.muted }}>
            Compiled dynamically by the CampusFolio Editorial Pipeline with verified student data,
            analytics, and faculty curation.
          </p>
          <div className="mt-8 text-xs" style={{ color: palette.subtle }}>
            editorial@campusfolio.edu • CampusFolio Publication Suite
          </div>
        </section>
      );

    default:
      return null;
  }
}

export function buildStandaloneNewsletterHtml(newsletter: NewsletterDetail): string {
  const palette = PALETTES[newsletter.theme] || PALETTES.uiet_dark;
  const pagesHtml = (newsletter.pages || [])
    .map(
      (p) => `
      <section style="page-break-after:always;background:${palette.pageBg};color:#fff;padding:48px 40px;min-height:1050px;box-sizing:border-box;">
        <div style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:${palette.accent};margin-bottom:10px;">${p.type.replace("_", " ")} • Page ${String(p.page_number || 0).padStart(2, "0")}</div>
        <h2 style="font-size:34px;font-weight:800;margin:0 0 18px;">${p.title}</h2>
        <p style="font-size:13px;color:${palette.muted};line-height:1.6;">Open this edition inside CampusFolio and click <strong>Print / Save PDF</strong> for full vector Recharts charts and styled A4 pages.</p>
      </section>`
    )
    .join("");
  return `<!doctype html><html><head><meta charset="utf-8"/><title>${newsletter.title}</title></head><body style="margin:0;background:#0c0e10;font-family:system-ui,sans-serif;">${pagesHtml}</body></html>`;
}

export function NewsletterPreview({ newsletter }: { newsletter: NewsletterDetail }) {
  const palette = PALETTES[newsletter.theme] || PALETTES.uiet_dark;
  const pages = newsletter.pages || [];

  return (
    <div className="newsletter-sheet font-uiet space-y-6">
      {pages.map((page) => renderDynamicPage(page, newsletter, palette))}
    </div>
  );
}
