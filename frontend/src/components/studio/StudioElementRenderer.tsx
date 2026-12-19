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
import type { StudioElement, StudioTheme } from "../../types/studio";

const CHART_COLORS = [
  "#C9F0F3",
  "#60BCE8",
  "#38BDF8",
  "#818CF8",
  "#34D399",
  "#FBBF24",
  "#F87171",
];

function initials(name: string): string {
  return name
    .replace(/Prof\.|Dr\.|Mr\./g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function StudioElementRenderer({
  element,
  theme,
  scale = 1,
  thumbnail = false,
}: {
  element: StudioElement;
  theme: StudioTheme;
  scale?: number;
  thumbnail?: boolean;
}) {
  const st = element.style;
  const textStyle: React.CSSProperties = {
    fontFamily: `"${st.font_family}", Inter, system-ui, sans-serif`,
    fontSize: `${st.font_size * scale}pt`,
    fontWeight: st.font_weight,
    fontStyle: st.font_style,
    textAlign: st.text_align,
    color: st.color,
    lineHeight: st.line_height,
    letterSpacing: `${st.letter_spacing * scale}px`,
  };

  if (element.type === "shape" || element.type === "divider") {
    return <div className="h-full w-full" />;
  }

  if (element.type === "image") {
    if (!element.content) {
      return (
        <div className="flex h-full w-full items-center justify-center border border-dashed border-white/30 bg-white/5 text-[10px] text-white/50">
          No image
        </div>
      );
    }
    return (
      <img
        src={element.content}
        alt={String(element.meta?.alt || "")}
        className="h-full w-full select-none"
        style={{
          objectFit: st.object_fit,
          borderRadius: `${st.border_radius}px`,
        }}
        draggable={false}
      />
    );
  }

  if (
    element.type === "heading" ||
    element.type === "text" ||
    element.type === "header" ||
    element.type === "footer" ||
    element.type === "page_number"
  ) {
    return (
      <div
        className="h-full w-full overflow-hidden whitespace-pre-wrap break-words"
        style={textStyle}
      >
        {element.content}
      </div>
    );
  }

  if (element.type === "toc") {
    const entries: { title: string; page: string }[] = element.meta?.entries || [];
    const cols = entries.length <= 18 ? "grid-cols-1" : "grid-cols-2";
    const points = entries.length <= 18 ? 14 : 10.5;
    return (
      <div className={`grid h-full w-full content-start overflow-hidden ${cols}`} style={{ columnGap: 22 * scale, rowGap: 8 * scale }}>
        {entries.length === 0 ? (
          <div className="col-span-2 text-xs opacity-60">
            Table of contents updates automatically as you add pages.
          </div>
        ) : (
          entries.map((item, idx) => (
            <div
              key={`${item.title}-${idx}`}
              className="flex items-baseline justify-between border-b border-white/15" style={{ gap: 8 * scale, paddingBottom: 6 * scale, lineHeight: 1.4 }}
            >
              <span
                className="break-words"
                style={{ fontSize: `${points * scale}pt`, color: theme.text_color }}
              >
                {item.title}
              </span>
              <strong className="whitespace-nowrap"
                style={{
                  fontSize: `${points * scale}pt`,
                  color: theme.primary_color,
                }}
              >
                {item.page}
              </strong>
            </div>
          ))
        )}
      </div>
    );
  }

  if (element.type === "statistics_card") {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center text-center">
        <div
          className="font-extrabold leading-none"
          style={{ fontSize: `${Math.max(6, 22 * scale)}pt`, color: st.color }}
        >
          {String(element.meta?.value ?? "—")}
        </div>
        <div
          className="mt-1 font-bold uppercase tracking-wider text-white"
          style={{ color: theme.text_color, fontSize: `${Math.max(4, 8.5 * scale)}pt` }}
        >
          {element.content}
        </div>
        {element.meta?.caption && !thumbnail && (
          <div
            className="mt-0.5 text-slate-400"
            style={{ fontSize: `${Math.max(4, 7 * scale)}pt` }}
          >
            {String(element.meta.caption)}
          </div>
        )}
      </div>
    );
  }

  if (element.type === "bar_chart") {
    const rows = element.meta?.rows || [];
    const series: { key: string; name: string; color?: string }[] = element.meta?.series || [
      { key: "count", name: "Count", color: theme.secondary_color },
    ];
    return (
      <div className="flex h-full w-full flex-col">
        <div
          className="mb-1 truncate font-bold uppercase tracking-wider text-white"
          style={{ color: theme.text_color, fontSize: `${Math.max(4, 8.5 * scale)}pt` }}
        >
          {element.content}
        </div>
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
              <XAxis
                dataKey={element.meta?.x_key || "label"}
                stroke={theme.muted_text_color}
                tick={{ fontSize: thumbnail ? 5 : 9 }}
              />
              <YAxis stroke={theme.muted_text_color} tick={{ fontSize: thumbnail ? 5 : 9 }} allowDecimals={false} />
              {!thumbnail && <Tooltip />}
              {!thumbnail && series.length > 1 && <Legend wrapperStyle={{ fontSize: 9 }} />}
              {series.map((s, i) => (
                <Bar
                  key={s.key}
                  dataKey={s.key}
                  name={s.name}
                  fill={s.color || CHART_COLORS[i % CHART_COLORS.length]}
                  radius={[3, 3, 0, 0]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (element.type === "pie_chart" || element.type === "donut_chart") {
    const rows: { name: string; value: number }[] = element.meta?.rows || [];
    return (
      <div className="flex h-full w-full flex-col">
        <div
          className="mb-1 truncate font-bold uppercase tracking-wider text-white"
          style={{ color: theme.text_color, fontSize: `${Math.max(4, 8.5 * scale)}pt` }}
        >
          {element.content}
        </div>
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={rows}
                dataKey="value"
                nameKey="name"
                innerRadius={element.type === "donut_chart" ? "46%" : 0}
                outerRadius="78%"
                paddingAngle={2}
                isAnimationActive={false}
              >
                {rows.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Pie>
              {!thumbnail && <Tooltip />}
              {!thumbnail && <Legend wrapperStyle={{ fontSize: 8.5 }} />}
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  }

  if (element.type === "faculty_profile_card") {
    const m = element.meta || {};
    return (
      <div className="flex h-full w-full items-center gap-3 overflow-hidden">
        {m.avatar_url ? (
          <img
            src={m.avatar_url}
            alt={m.full_name || element.content}
            className="h-12 w-12 shrink-0 rounded-full border-2 object-cover"
            style={{ borderColor: theme.primary_color }}
            draggable={false}
          />
        ) : (
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
            style={{ backgroundColor: theme.primary_color, color: theme.background_color }}
          >
            {initials(String(m.full_name || element.content))}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div
            className="truncate font-bold text-white"
            style={{ fontSize: `${Math.max(4, 10.5 * scale)}pt` }}
          >
            {m.full_name || element.content}
          </div>
          <div
            className="truncate font-medium"
            style={{ fontSize: `${Math.max(3.5, 8 * scale)}pt`, color: theme.primary_color }}
          >
            {m.designation || ""}
          </div>
          {!thumbnail && m.specialization && (
            <div
              className="truncate text-slate-400"
              style={{ fontSize: `${Math.max(3.5, 7 * scale)}pt` }}
            >
              {m.specialization}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (element.type === "student_profile_card") {
    const m = element.meta || {};
    const projects: { title: string; description?: string }[] = m.projects || [];
    const achievements: { title: string; issuer?: string }[] = m.achievements || [];
    const skills: string[] = m.skills || [];
    return (
      <div className="flex h-full w-full flex-col justify-between overflow-hidden">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {m.rank && (
                <span
                  className="rounded px-1.5 py-0.5 font-extrabold"
                  style={{
                    fontSize: `${Math.max(4, 9 * scale)}pt`,
                    backgroundColor: theme.primary_color,
                    color: theme.background_color,
                  }}
                >
                  #{m.rank}
                </span>
              )}
              <span
                className="truncate font-extrabold text-white"
                style={{ fontSize: `${Math.max(5, 13 * scale)}pt` }}
              >
                {m.full_name || element.content}
              </span>
              {typeof m.overall_score === "number" && (
                <span
                  className="rounded-full px-1.5 py-0.5 font-bold"
                  style={{
                    fontSize: `${Math.max(3.5, 7 * scale)}pt`,
                    backgroundColor: theme.secondary_color,
                    color: "#FFFFFF",
                  }}
                >
                  Score {m.overall_score.toFixed(1)}
                </span>
              )}
            </div>
            <div
              className="mt-0.5 text-slate-400"
              style={{ fontSize: `${Math.max(3.5, 7.5 * scale)}pt` }}
            >
              {m.roll_number || ""} • Year {m.year_of_study || ""}
              {typeof m.cgpa === "number" ? ` • CGPA ${m.cgpa.toFixed(2)}` : ""}
            </div>
            {m.headline && !thumbnail && (
              <div
                className="mt-1 truncate font-semibold"
                style={{ fontSize: `${Math.max(3.5, 8.5 * scale)}pt`, color: theme.primary_color }}
              >
                {m.headline}
              </div>
            )}
          </div>
          {m.avatar_url ? (
            <img
              src={m.avatar_url}
              alt={m.full_name || ""}
              className="h-14 w-14 shrink-0 rounded-full border-2 object-cover"
              style={{ borderColor: theme.primary_color }}
              draggable={false}
            />
          ) : (
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
              style={{ backgroundColor: theme.secondary_color, color: "#FFFFFF" }}
            >
              {initials(String(m.full_name || element.content))}
            </div>
          )}
        </div>

        {!thumbnail && (
          <div className="mt-2 space-y-1 overflow-hidden">
            {projects.slice(0, 2).map((p, i) => (
              <div
                key={i}
                className="truncate text-slate-200"
                style={{ fontSize: `${Math.max(3.5, 7.5 * scale)}pt` }}
              >
                <strong className="text-white">Project:</strong> {p.title}
                {p.description ? ` — ${p.description}` : ""}
              </div>
            ))}
            {achievements.slice(0, 2).map((a, i) => (
              <div
                key={i}
                className="break-words"
                style={{ fontSize: `${Math.max(3.5, 7.5 * scale)}pt`, color: theme.primary_color }}
              >
                <strong>★</strong> {a.title}
                {a.issuer ? ` (${a.issuer})` : ""}
              </div>
            ))}
          </div>
        )}

        {!thumbnail && skills.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1 overflow-hidden">
            {skills.slice(0, 5).map((sk) => (
              <span
                key={sk}
                className="rounded-full border border-white/20 px-2 py-0.5 font-medium"
                style={{
                  fontSize: `${Math.max(3, 6.5 * scale)}pt`,
                  color: theme.primary_color,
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

  return (
    <div className="h-full w-full overflow-hidden whitespace-pre-wrap break-words" style={textStyle}>
      {element.content}
    </div>
  );
}
