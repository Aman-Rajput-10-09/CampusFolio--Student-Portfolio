import { Award, FolderGit2, Globe, Instagram, Mail, MapPin, Sparkles } from "lucide-react";
import type { NewsletterDetail, NewsletterSnapshotStudent } from "../types";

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

function CrestEmblem({ accent, accentStrong }: { accent: string; accentStrong: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-44 w-44 drop-shadow-2xl sm:h-52 sm:w-52"
      aria-label="Institute Crest"
    >
      <defs>
        <radialGradient id="crestGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="65%" stopColor={accent} stopOpacity="0.92" />
          <stop offset="100%" stopColor={accentStrong} stopOpacity="1" />
        </radialGradient>
      </defs>
      {/* Outer gear teeth */}
      {Array.from({ length: 24 }).map((_, i) => (
        <rect
          key={i}
          x="111"
          y="6"
          width="18"
          height="22"
          rx="3"
          fill={accentStrong}
          transform={`rotate(${i * 15} 120 120)`}
        />
      ))}
      <circle cx="120" cy="120" r="96" fill={accentStrong} />
      <circle cx="120" cy="120" r="82" fill="url(#crestGlow)" />
      {/* Sunburst rays */}
      {Array.from({ length: 12 }).map((_, i) => (
        <line
          key={i}
          x1="120"
          y1="120"
          x2="120"
          y2="40"
          stroke="#ffffff"
          strokeWidth="2"
          strokeOpacity="0.35"
          transform={`rotate(${i * 30} 120 120)`}
        />
      ))}
      <circle
        cx="120"
        cy="120"
        r="58"
        fill="none"
        stroke="#0b3b5c"
        strokeWidth="2.5"
        strokeOpacity="0.45"
      />
      <text
        x="120"
        y="112"
        textAnchor="middle"
        fill="#0b3b5c"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="28"
        fontWeight="800"
        letterSpacing="2"
      >
        CF
      </text>
      <text
        x="120"
        y="134"
        textAnchor="middle"
        fill="#0b3b5c"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="10"
        fontWeight="700"
        letterSpacing="2.2"
      >
        PORTFOLIO
      </text>
      {/* Ribbon */}
      <path d="M36 164 Q120 184 204 164 L198 184 Q120 202 42 184 Z" fill="#1565a3" />
      <text
        x="120"
        y="181"
        textAnchor="middle"
        fill="#ffffff"
        fontFamily="Plus Jakarta Sans, sans-serif"
        fontSize="10"
        fontWeight="700"
        letterSpacing="1.6"
      >
        INNOVATION &amp; EXCELLENCE
      </text>
    </svg>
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
  palette: (typeof PALETTES)[keyof typeof PALETTES];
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
  palette: (typeof PALETTES)[keyof typeof PALETTES];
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
      style={{
        backgroundColor: palette.surface,
        borderColor: palette.border,
      }}
    >
      {/* Oversized pale-cyan overlapping numeral (signature UIET style) */}
      <div
        className="pointer-events-none select-none font-uiet text-6xl font-extrabold leading-none sm:text-7xl"
        style={{
          color: palette.accent,
          position: "absolute",
          top: "-18px",
          left: "16px",
          opacity: 0.9,
          textShadow: "0 4px 16px rgba(0,0,0,0.45)",
        }}
      >
        {index}
      </div>

      <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-uiet text-xl font-bold text-white">{student.full_name}</h3>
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

        {/* Circular Avatar Badge (signature UIET cutout style) */}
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
      </div>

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

export function buildStandaloneNewsletterHtml(newsletter: NewsletterDetail): string {
  const palette = PALETTES[newsletter.theme] || PALETTES.uiet_dark;
  const { snapshot } = newsletter;
  const editionLabel =
    newsletter.scope === "college"
      ? "Whole College Edition"
      : `${newsletter.department} Department`;

  const deptSections = snapshot.departments
    .map(
      (dept, dIdx) => `
      <section style="page-break-after:always;background:${palette.pageBg};color:#fff;padding:44px 40px;min-height:1050px;box-sizing:border-box;display:flex;flex-direction:column;">
        <div style="text-align:center;margin-bottom:36px;">
          <span style="display:inline-block;background:${palette.pillBg};border:1px solid ${palette.border};border-radius:16px;padding:12px 32px;font-size:28px;font-weight:800;">
            ${dept.name}
          </span>
          <div style="margin-top:10px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${palette.accent};">
            Chapter ${String(dIdx + 1).padStart(2, "0")} • ${dept.student_count} Students • ${dept.project_count} Projects • ${dept.achievement_count} Honors
          </div>
        </div>
        <div style="display:grid;gap:28px;">
          ${dept.students
            .map(
              (s, sIdx) => `
            <div style="position:relative;background:${palette.surface};border:1px solid ${palette.border};border-radius:16px;padding:26px 24px 20px;">
              <div style="position:absolute;top:-16px;left:16px;font-size:52px;font-weight:800;line-height:1;color:${palette.accent};">${sIdx + 1}</div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-top:18px;">
                <div>
                  <div style="font-size:20px;font-weight:700;">${s.full_name} ${s.cgpa != null ? `<span style="background:${palette.accent};color:${palette.pageBg};font-size:11px;padding:2px 8px;border-radius:999px;margin-left:6px;">CGPA ${s.cgpa.toFixed(2)}</span>` : ""}</div>
                  <div style="font-size:12px;color:${palette.subtle};margin-top:3px;">(${s.roll_number}) • Year ${s.year_of_study}</div>
                  ${s.headline ? `<div style="font-size:13px;color:${palette.accent};font-weight:600;margin-top:8px;">${s.headline}</div>` : ""}
                </div>
                <div style="width:58px;height:58px;border-radius:50%;border:2px solid ${palette.accent};background:${palette.accentStrong};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;flex-shrink:0;">${initials(s.full_name)}</div>
              </div>
              <ul style="margin:12px 0 0;padding-left:18px;font-size:12px;line-height:1.6;color:${palette.muted};">
                ${s.achievements.slice(0, 3).map((a) => `<li><strong>${a.title}</strong>${a.issuer ? ` (${a.issuer})` : ""}</li>`).join("")}
                ${s.projects.slice(0, 2).map((p) => `<li>Project: <strong>${p.title}</strong> — ${p.description}</li>`).join("")}
              </ul>
              <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:6px;">
                ${s.skills.slice(0, 6).map((sk) => `<span style="font-size:10px;border:1px solid ${palette.border};color:${palette.accent};padding:2px 8px;border-radius:999px;">${sk}</span>`).join("")}
              </div>
            </div>
          `
            )
            .join("")}
        </div>
        <footer style="margin-top:auto;padding-top:20px;border-top:1px solid ${palette.border};font-size:11px;color:${palette.muted};display:flex;justify-content:flex-end;gap:10px;">
          <span>${editionLabel} | CampusFolio</span><span>|</span><strong>${String(dIdx + 4).padStart(2, "0")}</strong>
        </footer>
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
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 0; }
    body { margin: 0; background: #0c0e10; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    main { max-width: 794px; margin: 0 auto; }
  </style>
</head>
<body>
  <main>
    <section style="page-break-after:always;position:relative;overflow:hidden;background:${palette.pageBg};color:#fff;min-height:1100px;display:flex;flex-direction:column;justify-content:flex-end;padding:56px 48px;box-sizing:border-box;">
      <div style="position:absolute;top:-140px;right:-100px;width:620px;height:620px;border-radius:50%;background:linear-gradient(135deg,${palette.accent},${palette.accentStrong});opacity:.92;"></div>
      <div style="position:relative;z-index:2;text-align:center;margin-bottom:70px;">
        <div style="display:inline-block;padding:12px 24px;border-radius:999px;background:rgba(15,30,54,0.85);border:2px solid ${palette.accent};font-size:13px;font-weight:700;letter-spacing:.18em;text-transform:uppercase;">${editionLabel}</div>
      </div>
      <div style="position:relative;z-index:2;">
        <h1 style="font-size:64px;line-height:1.02;margin:0;font-weight:800;letter-spacing:-.02em;">${newsletter.title}</h1>
        <p style="font-size:24px;color:${palette.accent};font-weight:700;margin:18px 0 28px;">Academic Year : ${newsletter.academic_year}</p>
        <p style="font-size:13px;color:${palette.muted};max-width:520px;margin:0 0 20px;line-height:1.6;">${newsletter.subtitle}</p>
        <div style="font-size:12px;color:${palette.muted};">editorial@campusfolio.edu • @campusfolio_official</div>
      </div>
    </section>
    <section style="page-break-after:always;background:${palette.pageBg};color:#fff;min-height:1050px;padding:56px 48px;box-sizing:border-box;display:flex;flex-direction:column;">
      <div style="border-left:12px solid #fff;padding-left:24px;">
        <h2 style="font-size:48px;font-weight:800;margin:0;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          <span>ABOUT</span>
          <span style="background:${palette.highlightBoxBg};color:${palette.highlightBoxText};padding:4px 18px;">${newsletter.scope === "college" ? "CAMPUS" : (newsletter.department || "DEPT").toUpperCase()}</span>
        </h2>
        <div style="height:4px;background:#fff;margin:20px 0 18px;"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;font-size:13px;line-height:1.65;color:${palette.muted};">
          <div><strong style="color:#fff;display:block;margin-bottom:6px;">EDITOR'S NOTE</strong>${newsletter.editor_note}</div>
          <div style="border-left:2px solid #fff;padding-left:20px;"><strong style="color:#fff;display:block;margin-bottom:6px;">YEAR AT A GLANCE</strong>${snapshot.stats.student_count} featured students completed ${snapshot.stats.project_count} technical projects and earned ${snapshot.stats.achievement_count} honors (Avg CGPA ${snapshot.stats.avg_cgpa != null ? snapshot.stats.avg_cgpa.toFixed(2) : "—"}).</div>
        </div>
        <div style="margin-top:36px;background:${palette.calloutBg};color:${palette.calloutText};padding:28px 32px;border-radius:10px;font-size:24px;font-weight:800;letter-spacing:.04em;">
          CULTIVATING INNOVATION AND RESILIENCE
        </div>
      </div>
      <footer style="margin-top:auto;padding-top:20px;border-top:1px solid ${palette.border};font-size:11px;color:${palette.muted};">
        <strong>01</strong> | editorial@campusfolio.edu
      </footer>
    </section>
    ${deptSections}
  </main>
</body>
</html>`;
}

export function NewsletterPreview({ newsletter }: { newsletter: NewsletterDetail }) {
  const palette = PALETTES[newsletter.theme] || PALETTES.uiet_dark;
  const { stats, spotlight, departments } = newsletter.snapshot;
  const editionLabel =
    newsletter.scope === "college"
      ? "Whole College Edition"
      : `${newsletter.department} Department`;

  // Compute Contents page items dynamically
  const tocItems: { title: string; pages: string }[] = [
    { title: "About & Year at a Glance", pages: "01" },
  ];
  let cursor = 2;
  if (spotlight) {
    tocItems.push({ title: "Student Spotlight & Featured Work", pages: String(cursor).padStart(2, "0") });
    cursor += 1;
  }
  departments.forEach((d) => {
    tocItems.push({
      title: `${d.name} (${d.student_count})`,
      pages: String(cursor).padStart(2, "0"),
    });
    cursor += 1;
  });

  const spotlightPageNum = 2;
  const firstDeptPageNum = spotlight ? 3 : 2;

  return (
    <div className="newsletter-sheet font-uiet space-y-6">
      {/* ═══════════════ PAGE 1: UIET-STYLE COVER PAGE ═══════════════ */}
      <section
        className="newsletter-page relative flex min-h-[760px] flex-col justify-between overflow-hidden rounded-2xl shadow-2xl"
        style={{ backgroundColor: palette.pageBg, color: palette.text }}
      >
        {/* Top-right organic curved cyan sweep */}
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-[520px] w-[520px] rounded-full opacity-95"
          style={{
            background: `linear-gradient(150deg, ${palette.accent} 0%, ${palette.accentStrong} 100%)`,
          }}
        />
        {/* Vertical stripe accent circle (top-right) */}
        <div className="uiet-stripes-v pointer-events-none absolute right-6 top-0 h-44 w-44 rounded-full opacity-80" />
        {/* University seal badge at top-right */}
        <div className="absolute right-8 top-8 z-10 flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 border-white bg-white/95 text-center shadow-lg">
          <div className="text-[8px] font-extrabold uppercase tracking-wider text-rose-700">
            Est. 2026
          </div>
          <div className="text-lg font-extrabold leading-none text-slate-900">CF</div>
          <div className="text-[7px] font-bold uppercase tracking-wider text-slate-600">
            Verified
          </div>
        </div>

        {/* Left edge small blue pill dot */}
        <div
          className="pointer-events-none absolute -left-5 top-40 h-14 w-10 rounded-full"
          style={{ backgroundColor: palette.accentStrong }}
        />

        {/* Horizontal stripe accent circle (right mid) */}
        <div className="uiet-stripes-h pointer-events-none absolute -right-10 top-[340px] h-32 w-32 rounded-full opacity-75" />

        {/* Bottom-right soft cyan arc */}
        <div
          className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full opacity-90"
          style={{
            background: `linear-gradient(135deg, ${palette.accent}, ${palette.accentStrong})`,
          }}
        />

        {/* Center Crest Emblem */}
        <div className="relative z-10 flex flex-col items-center px-8 pt-24 sm:pt-28">
          <CrestEmblem accent={palette.accent} accentStrong={palette.accentStrong} />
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

        {/* Bold Oversized Title + Metadata Block */}
        <div className="relative z-10 px-8 pb-12 pt-10 sm:px-12">
          <h1 className="max-w-xl text-5xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-6xl">
            {newsletter.title}
          </h1>
          <p
            className="mt-4 text-xl font-bold tracking-tight sm:text-2xl"
            style={{ color: palette.accentText }}
          >
            Academic Year : {newsletter.academic_year}
          </p>
          <p className="mt-3 max-w-lg text-sm leading-6" style={{ color: palette.muted }}>
            {newsletter.subtitle}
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
                  ? "All Departments • Verified Student Portfolio Publication"
                  : `Department of ${newsletter.department} • Annual Publication`}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════ PAGE 2: CONTENTS PAGE ═══════════════ */}
      <section
        className="newsletter-page relative flex min-h-[680px] flex-col overflow-hidden rounded-2xl shadow-xl"
        style={{ backgroundColor: palette.pageBg, color: palette.text }}
      >
        <div
          className="pointer-events-none absolute -right-24 top-10 h-[520px] w-[520px] rounded-full opacity-35"
          style={{ backgroundColor: palette.surfaceAlt }}
        />
        <div className="uiet-stripes-h pointer-events-none absolute -right-10 bottom-20 h-32 w-32 rounded-full opacity-35" />
        <div className="uiet-stripes-v pointer-events-none absolute -bottom-12 left-10 h-32 w-32 rounded-full opacity-25" />

        <div className="relative z-10 px-8 pb-10 pt-12 sm:px-12">
          <h2
            className="text-4xl font-extrabold tracking-tight sm:text-5xl"
            style={{ color: palette.accent }}
          >
            Contents.
          </h2>

          <div className="mt-10 grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {tocItems.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="flex items-start justify-between gap-4 border-b pb-4"
                style={{ borderColor: palette.border }}
              >
                <div className="text-base font-medium text-white/95 sm:text-lg">{item.title}</div>
                <div className="text-2xl font-extrabold leading-none text-white">{item.pages}</div>
              </div>
            ))}
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <div
              className="flex flex-col items-center justify-center rounded-full border-4 p-6 text-center shadow-lg"
              style={{
                borderColor: palette.accent,
                backgroundColor: palette.surface,
              }}
            >
              <div className="text-3xl font-extrabold" style={{ color: palette.accent }}>
                {stats.student_count}
              </div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/80">
                Students Featured
              </div>
            </div>
            <div
              className="flex flex-col items-center justify-center rounded-full border-4 p-6 text-center shadow-lg"
              style={{
                borderColor: palette.accentStrong,
                backgroundColor: palette.surface,
              }}
            >
              <div className="text-3xl font-extrabold text-white">{stats.project_count}</div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/80">
                Projects Showcased
              </div>
            </div>
            <div
              className="flex flex-col items-center justify-center rounded-full border-4 p-6 text-center shadow-lg"
              style={{
                borderColor: palette.accent,
                backgroundColor: palette.surface,
              }}
            >
              <div className="text-3xl font-extrabold" style={{ color: palette.accent }}>
                {stats.achievement_count}
              </div>
              <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/80">
                Honors &amp; Awards
              </div>
            </div>
          </div>
        </div>

        <PageFooter pageNum={0} label="Table of Contents • CampusFolio" palette={palette} />
      </section>

      {/* ═══════════════ PAGE 3: ABOUT & EDITOR'S NOTE (SIGNATURE VERTICAL BAR) ═══════════════ */}
      <section
        className="newsletter-page relative flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
        style={{ backgroundColor: palette.pageBg, color: palette.text }}
      >
        {/* Left signature white vertical stripe */}
        <div className="absolute bottom-14 left-6 top-0 w-3 bg-white sm:left-8 sm:w-4" />

        <div className="relative z-10 flex-1 pl-14 pr-8 pt-10 sm:pl-20 sm:pr-12">
          <div className="text-right text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: palette.accent }}>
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

          {/* Double white horizontal divider */}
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
                {newsletter.editor_note}
              </p>
            </div>
            <div className="sm:border-l-2 sm:border-white sm:pl-6">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                Fostering All-Round Growth
              </h3>
              <p className="mt-2 text-xs leading-6" style={{ color: palette.muted }}>
                Across {stats.department_count} department{stats.department_count === 1 ? "" : "s"},
                our verified student community built {stats.project_count} technical project
                {stats.project_count === 1 ? "" : "s"} and earned {stats.achievement_count}{" "}
                recognition{stats.achievement_count === 1 ? "" : "s"} with an average CGPA of{" "}
                {stats.avg_cgpa != null ? stats.avg_cgpa.toFixed(2) : "—"}.
              </p>
            </div>
          </div>

          {/* Dark banner KPI row */}
          <div
            className="mt-8 grid grid-cols-2 gap-3 rounded-xl border p-4 sm:grid-cols-4"
            style={{ backgroundColor: palette.surface, borderColor: palette.border }}
          >
            {[
              { label: "Students", value: stats.student_count },
              { label: "Projects", value: stats.project_count },
              { label: "Honors", value: stats.achievement_count },
              { label: "Avg CGPA", value: stats.avg_cgpa != null ? stats.avg_cgpa.toFixed(2) : "—" },
            ].map((k) => (
              <div key={k.label} className="text-center">
                <div className="text-2xl font-extrabold" style={{ color: palette.accent }}>
                  {k.value}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-widest" style={{ color: palette.subtle }}>
                  {k.label}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom split: mint headline + high-contrast white manifesto box */}
          <div className="mt-8 grid gap-6 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <div className="text-2xl font-extrabold leading-tight tracking-tight" style={{ color: palette.accent }}>
                BUILDING VERIFIED TALENT FOR TOMORROW&rsquo;S TECHNOLOGY
              </div>
              {stats.top_skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {stats.top_skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ borderColor: palette.border, color: palette.accent }}
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              )}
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
              <div className="mt-4 h-[2px] w-16" style={{ backgroundColor: palette.pageBg }} />
            </div>
          </div>
        </div>

        <PageFooter pageNum={1} label="editorial@campusfolio.edu" palette={palette} />
      </section>

      {/* ═══════════════ PAGE 4: STUDENT SPOTLIGHT (EXACT PAGE 07 STYLE) ═══════════════ */}
      {spotlight && (
        <section
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="grid flex-1 gap-8 px-8 pb-8 pt-12 sm:grid-cols-12 sm:px-12">
            {/* Left Column: Title + Metadata */}
            <div className="flex flex-col justify-between sm:col-span-5">
              <div>
                <h2 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-white">
                  Student
                  <br />
                  Spotlight
                </h2>
                <h3
                  className="mt-6 text-xl font-bold leading-snug"
                  style={{ color: palette.accent }}
                >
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
                  {spotlight.achievements[0] && (
                    <div>
                      <div className="font-bold text-white">Top Recognition :</div>
                      <div style={{ color: palette.accent }}>{spotlight.achievements[0].title}</div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 border-t border-white/60 pt-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white text-slate-900 shadow">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div className="text-[11px] leading-snug" style={{ color: palette.muted }}>
                    <div className="font-semibold text-white">Verified Portfolio</div>
                    <div>{spotlight.email}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Circular Portrait + Abstract */}
            <div className="flex flex-col sm:col-span-7">
              <div className="flex justify-end">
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
              </div>

              <div className="mt-8">
                <h4 className="text-right text-2xl font-bold text-white">Abstract</h4>
                <p
                  className="mt-4 text-justify text-xs leading-6 sm:text-[13px]"
                  style={{ color: palette.muted }}
                >
                  {spotlight.bio ||
                    spotlight.resume_summary ||
                    "Recognized for outstanding academic rigor, engineering execution, and meaningful contributions throughout the academic year."}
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

                {spotlight.skills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {spotlight.skills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: palette.highlightBoxBg,
                          color: palette.highlightBoxText,
                        }}
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <PageFooter
            pageNum={spotlightPageNum}
            label={`${editionLabel} | CampusFolio`}
            palette={palette}
            rightAligned
          />
        </section>
      )}

      {/* ═══════════════ PAGES 5+: DEPARTMENT CHAPTERS (EXACT PAGE 18 STYLE) ═══════════════ */}
      {departments.map((dept, dIdx) => (
        <section
          key={dept.name}
          className="newsletter-page flex min-h-[700px] flex-col overflow-hidden rounded-2xl shadow-xl"
          style={{ backgroundColor: palette.pageBg, color: palette.text }}
        >
          <div className="flex-1 px-8 pb-10 pt-10 sm:px-12">
            {/* Dark rounded header pill (signature Curricular Achievements bar) */}
            <div className="mb-10 flex flex-col items-center text-center">
              <div
                className="inline-flex items-center gap-3 rounded-2xl border px-8 py-3 shadow-lg"
                style={{ backgroundColor: palette.pillBg, borderColor: palette.border }}
              >
                <Globe className="h-5 w-5" style={{ color: palette.accent }} />
                <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  {dept.name}
                </h2>
              </div>
              <div
                className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: palette.accent }}
              >
                Chapter {String(dIdx + 1).padStart(2, "0")} • Curricular Achievements &amp;
                Portfolios • {dept.student_count} Student{dept.student_count === 1 ? "" : "s"}
              </div>
            </div>

            <div className="space-y-8">
              {dept.students.map((s, sIdx) => (
                <StudentBadgeCard
                  key={s.student_id}
                  student={s}
                  index={sIdx + 1}
                  palette={palette}
                />
              ))}
            </div>
          </div>

          <PageFooter
            pageNum={firstDeptPageNum + dIdx}
            label={`${dept.name} | CampusFolio`}
            palette={palette}
            rightAligned
          />
        </section>
      ))}
    </div>
  );
}
