import { Award, FolderGit2, Sparkles } from "lucide-react";
import type { NewsletterDetail } from "../types";

const THEME_STYLES = {
  editorial: {
    pageBg: "bg-[#faf8f4]",
    heroBg: "bg-[#0f1e36] text-white",
    accentText: "text-[#c2410c]",
    accentBg: "bg-[#c2410c] text-white",
    accentSoft: "bg-[#fff7ed] text-[#9a3412] border-[#fed7aa]",
    quoteBg: "bg-[#172b4d] text-[#faf8f4]",
    chapterNum: "text-[#d6cbb8]",
    rule: "border-stone-300",
    chip: "bg-stone-100 text-stone-700 border border-stone-200",
    cardBg: "bg-white border-stone-200",
    badge: "bg-[#f59e0b]/20 text-[#fde68a] border-[#f59e0b]/30",
  },
  modern: {
    pageBg: "bg-white",
    heroBg: "bg-slate-950 text-white",
    accentText: "text-indigo-600",
    accentBg: "bg-indigo-600 text-white",
    accentSoft: "bg-indigo-50 text-indigo-800 border-indigo-200",
    quoteBg: "bg-slate-900 text-white",
    chapterNum: "text-slate-200",
    rule: "border-slate-200",
    chip: "bg-slate-100 text-slate-700 border border-slate-200",
    cardBg: "bg-slate-50/60 border-slate-200",
    badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30",
  },
  classic: {
    pageBg: "bg-[#fcfbf7]",
    heroBg: "bg-[#143326] text-white",
    accentText: "text-[#a16207]",
    accentBg: "bg-[#a16207] text-white",
    accentSoft: "bg-[#fefce8] text-[#854d0e] border-[#fde047]",
    quoteBg: "bg-[#1c4635] text-[#fcfbf7]",
    chapterNum: "text-[#d5d1c0]",
    rule: "border-stone-300",
    chip: "bg-[#f3f1e9] text-stone-700 border border-stone-200",
    cardBg: "bg-white border-stone-200",
    badge: "bg-amber-400/20 text-amber-200 border-amber-300/30",
  },
} as const;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function buildStandaloneNewsletterHtml(newsletter: NewsletterDetail): string {
  const { snapshot } = newsletter;
  const themeColors =
    newsletter.theme === "modern"
      ? { hero: "#020617", page: "#ffffff", accent: "#4f46e5", quote: "#0f172a" }
      : newsletter.theme === "classic"
        ? { hero: "#143326", page: "#fcfbf7", accent: "#a16207", quote: "#1c4635" }
        : { hero: "#0f1e36", page: "#faf8f4", accent: "#c2410c", quote: "#172b4d" };

  const deptHtml = snapshot.departments
    .map(
      (dept, idx) => `
      <section style="margin-top:44px;">
        <div style="display:flex;align-items:baseline;justify-content:space-between;border-bottom:2px solid #d6d3d1;padding-bottom:10px;margin-bottom:24px;">
          <div>
            <span style="font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:${themeColors.accent};font-weight:700;">Chapter ${String(idx + 1).padStart(2, "0")}</span>
            <h2 style="font-family:'Playfair Display',Georgia,serif;font-size:30px;margin:4px 0 0;color:#0f172a;">${dept.name}</h2>
          </div>
          <span style="font-size:13px;color:#57534e;">${dept.student_count} students • ${dept.project_count} projects • ${dept.achievement_count} honors</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px;">
          ${dept.students
            .map(
              (s) => `
            <article style="background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:20px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                <div>
                  <h3 style="font-family:'Playfair Display',Georgia,serif;font-size:20px;margin:0;color:#0f172a;">${s.full_name}</h3>
                  <p style="font-size:12px;color:#78716c;margin:4px 0 0;">${s.roll_number} • Year ${s.year_of_study}</p>
                </div>
                ${s.cgpa != null ? `<span style="background:${themeColors.accent};color:#fff;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;">CGPA ${s.cgpa.toFixed(2)}</span>` : ""}
              </div>
              ${s.headline ? `<p style="font-size:14px;font-weight:600;color:#334155;margin:12px 0 6px;">${s.headline}</p>` : ""}
              ${s.bio ? `<p style="font-size:13px;line-height:1.55;color:#57534e;margin:0 0 12px;">${s.bio}</p>` : ""}
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                ${s.skills.slice(0, 6).map((sk) => `<span style="font-size:11px;background:#f5f5f4;border:1px solid #e7e5e4;color:#44403c;padding:2px 8px;border-radius:999px;">${sk}</span>`).join("")}
              </div>
              ${
                s.projects.length
                  ? `<div style="border-top:1px solid #f5f5f4;padding-top:10px;margin-top:8px;">
                      <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#78716c;font-weight:700;margin-bottom:6px;">Key Projects</div>
                      ${s.projects.slice(0, 2).map((p) => `<div style="font-size:12px;margin-bottom:4px;"><strong>${p.title}:</strong> ${p.description}</div>`).join("")}
                    </div>`
                  : ""
              }
              ${
                s.achievements.length
                  ? `<div style="border-top:1px solid #f5f5f4;padding-top:10px;margin-top:8px;">
                      <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${themeColors.accent};font-weight:700;margin-bottom:6px;">Recognitions</div>
                      ${s.achievements.slice(0, 2).map((a) => `<div style="font-size:12px;margin-bottom:4px;"><strong>${a.title}</strong>${a.issuer ? ` — ${a.issuer}` : ""}</div>`).join("")}
                    </div>`
                  : ""
              }
            </article>
          `
            )
            .join("")}
        </div>
      </section>
    `
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${newsletter.title} — ${newsletter.academic_year}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Playfair+Display:wght@600;700;800&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;background:${themeColors.page};color:#0f172a;font-family:Inter,system-ui,sans-serif;">
  <main style="max-width:1040px;margin:0 auto;background:${themeColors.page};">
    <header style="background:${themeColors.hero};color:#fff;padding:64px 48px;">
      <div style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;opacity:.8;">CampusFolio Annual Publication • ${newsletter.academic_year} • ${newsletter.scope === "college" ? "Whole College Edition" : `${newsletter.department} Edition`}</div>
      <h1 style="font-family:'Playfair Display',Georgia,serif;font-size:52px;line-height:1.08;margin:16px 0 12px;">${newsletter.title}</h1>
      <p style="font-size:18px;line-height:1.5;max-width:680px;opacity:.88;margin:0;">${newsletter.subtitle}</p>
    </header>
    <section style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:28px 48px;background:#fff;border-bottom:1px solid #e7e5e4;text-align:center;">
      <div><div style="font-family:'Playfair Display',Georgia,serif;font-size:34px;font-weight:700;color:${themeColors.accent};">${snapshot.stats.student_count}</div><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#78716c;">Featured Students</div></div>
      <div><div style="font-family:'Playfair Display',Georgia,serif;font-size:34px;font-weight:700;">${snapshot.stats.project_count}</div><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#78716c;">Projects Built</div></div>
      <div><div style="font-family:'Playfair Display',Georgia,serif;font-size:34px;font-weight:700;">${snapshot.stats.achievement_count}</div><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#78716c;">Honors & Awards</div></div>
      <div><div style="font-family:'Playfair Display',Georgia,serif;font-size:34px;font-weight:700;">${snapshot.stats.avg_cgpa != null ? snapshot.stats.avg_cgpa.toFixed(2) : "—"}</div><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#78716c;">Average CGPA</div></div>
    </section>
    <div style="padding:40px 48px 64px;">
      <section style="background:${themeColors.quote};color:#fff;padding:32px 36px;border-radius:14px;">
        <div style="font-size:11px;letter-spacing:.18em;text-transform:uppercase;opacity:.75;margin-bottom:8px;">Editor's Note</div>
        <p style="font-family:'Playfair Display',Georgia,serif;font-size:20px;line-height:1.55;margin:0;font-style:italic;">"${newsletter.editor_note}"</p>
      </section>
      ${deptHtml}
      <footer style="margin-top:56px;padding-top:20px;border-top:1px solid #d6d3d1;font-size:12px;color:#78716c;display:flex;justify-content:space-between;">
        <span>CampusFolio • ${newsletter.academic_year}</span>
        <span>${newsletter.scope === "college" ? "Whole College Edition" : `${newsletter.department} Department Edition`}</span>
      </footer>
    </div>
  </main>
</body>
</html>`;
}

export function NewsletterPreview({ newsletter }: { newsletter: NewsletterDetail }) {
  const theme = THEME_STYLES[newsletter.theme] || THEME_STYLES.editorial;
  const { stats, spotlight, departments } = newsletter.snapshot;

  return (
    <article
      className={`newsletter-sheet overflow-hidden rounded-2xl border border-stone-200 shadow-lg ${theme.pageBg}`}
    >
      {/* Editorial Dark Masthead */}
      <header className={`${theme.heroBg} px-8 py-12 sm:px-12 sm:py-16`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-80">
            CampusFolio Annual Publication
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${theme.badge}`}
          >
            {newsletter.academic_year} •{" "}
            {newsletter.scope === "college"
              ? "Whole College Edition"
              : `${newsletter.department} Edition`}
          </span>
        </div>

        <h1 className="font-editorial mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
          {newsletter.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 opacity-85 sm:text-lg">
          {newsletter.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-white/15 pt-5 text-xs uppercase tracking-[0.16em] opacity-75">
          <span>
            Issued{" "}
            {new Date(newsletter.created_at).toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </span>
          <span>•</span>
          <span>
            {stats.department_count} Department{stats.department_count === 1 ? "" : "s"}
          </span>
          <span>•</span>
          <span>Verified Student Records</span>
        </div>
      </header>

      {/* Oversized KPI Data Callout Strip */}
      <section className={`grid grid-cols-2 divide-x border-b bg-white sm:grid-cols-4 ${theme.rule}`}>
        <div className="px-4 py-6 text-center">
          <div className={`font-editorial text-4xl font-bold ${theme.accentText}`}>
            {stats.student_count}
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Featured Students
          </div>
        </div>
        <div className="px-4 py-6 text-center">
          <div className="font-editorial text-4xl font-bold text-slate-900">
            {stats.project_count}
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Projects Built
          </div>
        </div>
        <div className="px-4 py-6 text-center">
          <div className="font-editorial text-4xl font-bold text-slate-900">
            {stats.achievement_count}
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Honors &amp; Awards
          </div>
        </div>
        <div className="px-4 py-6 text-center">
          <div className="font-editorial text-4xl font-bold text-slate-900">
            {stats.avg_cgpa != null ? stats.avg_cgpa.toFixed(2) : "—"}
          </div>
          <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-500">
            Average CGPA
          </div>
        </div>
      </section>

      <div className="space-y-12 px-6 py-10 sm:px-12 sm:py-12">
        {/* Asymmetric 70/30 Editorial Spotlight + Editor's Note */}
        <section className="grid gap-6 lg:grid-cols-12">
          {spotlight && (
            <div className={`rounded-2xl border p-7 lg:col-span-7 ${theme.cardBg}`}>
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-stone-500">
                <Sparkles className={`h-3.5 w-3.5 ${theme.accentText}`} />
                Student of the Issue
              </div>
              <div className="mt-4 flex items-center gap-4">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-bold shadow-sm ${theme.accentBg}`}
                >
                  {initials(spotlight.full_name)}
                </div>
                <div>
                  <h2 className="font-editorial text-2xl font-bold text-slate-900 sm:text-3xl">
                    {spotlight.full_name}
                  </h2>
                  <p className="text-xs font-medium text-stone-500">
                    {spotlight.roll_number} • {spotlight.department} • Year{" "}
                    {spotlight.year_of_study}
                    {spotlight.cgpa != null ? ` • CGPA ${spotlight.cgpa.toFixed(2)}` : ""}
                  </p>
                </div>
              </div>
              {spotlight.headline && (
                <p className={`mt-4 text-sm font-semibold ${theme.accentText}`}>
                  {spotlight.headline}
                </p>
              )}
              {spotlight.bio && (
                <p className="mt-2 text-sm leading-6 text-stone-600">{spotlight.bio}</p>
              )}
              {spotlight.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {spotlight.skills.slice(0, 6).map((sk) => (
                    <span
                      key={sk}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${theme.chip}`}
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              )}
              {spotlight.achievements.length > 0 && (
                <div className={`mt-5 rounded-xl border p-3.5 text-xs ${theme.accentSoft}`}>
                  <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
                    <Award className="h-3.5 w-3.5" />
                    Highlighted Honor
                  </div>
                  <div className="mt-1 font-semibold">{spotlight.achievements[0].title}</div>
                  {spotlight.achievements[0].description && (
                    <div className="mt-0.5 opacity-90">
                      {spotlight.achievements[0].description}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            className={`flex flex-col justify-between rounded-2xl p-7 ${theme.quoteBg} ${
              spotlight ? "lg:col-span-5" : "lg:col-span-12"
            }`}
          >
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.2em] opacity-70">
                Editor&rsquo;s Note
              </div>
              <blockquote className="font-editorial mt-4 text-lg italic leading-relaxed sm:text-xl">
                &ldquo;{newsletter.editor_note}&rdquo;
              </blockquote>
            </div>
            {stats.top_skills.length > 0 && (
              <div className="mt-8 border-t border-white/15 pt-4">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] opacity-65">
                  Defining Skills of the Year
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {stats.top_skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/90"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Department Chapters */}
        {departments.map((dept, idx) => (
          <section key={dept.name} className="space-y-6">
            <div
              className={`flex flex-wrap items-end justify-between gap-4 border-b-2 pb-3 ${theme.rule}`}
            >
              <div className="flex items-baseline gap-4">
                <span className={`font-editorial text-4xl font-bold leading-none ${theme.chapterNum}`}>
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div>
                  <div
                    className={`text-[10px] font-bold uppercase tracking-[0.2em] ${theme.accentText}`}
                  >
                    Department Chapter
                  </div>
                  <h2 className="font-editorial text-2xl font-bold text-slate-900 sm:text-3xl">
                    {dept.name}
                  </h2>
                </div>
              </div>
              <div className="text-xs font-medium text-stone-500">
                {dept.student_count} student{dept.student_count === 1 ? "" : "s"} •{" "}
                {dept.project_count} project{dept.project_count === 1 ? "" : "s"} •{" "}
                {dept.achievement_count} honor{dept.achievement_count === 1 ? "" : "s"}
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {dept.students.map((s) => (
                <div
                  key={s.student_id}
                  className={`flex flex-col justify-between rounded-xl border p-5 transition ${theme.cardBg}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
                          {initials(s.full_name)}
                        </div>
                        <div>
                          <h3 className="font-editorial text-lg font-bold leading-snug text-slate-900">
                            {s.full_name}
                          </h3>
                          <p className="text-xs text-stone-500">
                            {s.roll_number} • Year {s.year_of_study}
                          </p>
                        </div>
                      </div>
                      {s.cgpa != null && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.accentBg}`}
                        >
                          {s.cgpa.toFixed(2)}
                        </span>
                      )}
                    </div>

                    {s.headline && (
                      <p className="mt-3 text-sm font-semibold text-slate-800">{s.headline}</p>
                    )}
                    {s.bio && <p className="mt-1 text-xs leading-5 text-stone-600">{s.bio}</p>}

                    {s.skills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {s.skills.slice(0, 6).map((sk) => (
                          <span
                            key={sk}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${theme.chip}`}
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {(s.projects.length > 0 || s.achievements.length > 0) && (
                    <div className="mt-4 space-y-2 border-t border-stone-200/80 pt-3 text-xs">
                      {s.projects.slice(0, 2).map((p) => (
                        <div key={p.id} className="flex items-start gap-2 text-stone-700">
                          <FolderGit2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
                          <span>
                            <strong className="text-slate-900">{p.title}</strong>
                            {p.description ? ` — ${p.description}` : ""}
                          </span>
                        </div>
                      ))}
                      {s.achievements.slice(0, 2).map((a) => (
                        <div key={a.id} className="flex items-start gap-2 text-stone-700">
                          <Award className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
                          <span>
                            <strong className="text-slate-900">{a.title}</strong>
                            {a.issuer ? ` (${a.issuer})` : ""}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* Colophon Footer */}
        <footer
          className={`flex flex-wrap items-center justify-between gap-2 border-t pt-6 text-xs text-stone-500 ${theme.rule}`}
        >
          <span className="font-editorial text-sm font-bold text-slate-900">CampusFolio</span>
          <span>
            {newsletter.academic_year} Annual Edition •{" "}
            {newsletter.scope === "college"
              ? "Whole College"
              : `${newsletter.department} Department`}
          </span>
        </footer>
      </div>
    </article>
  );
}
