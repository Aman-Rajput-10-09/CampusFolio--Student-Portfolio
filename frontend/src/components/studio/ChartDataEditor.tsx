import { Plus, Trash2 } from "lucide-react";
import type { StudioElement } from "../../types/studio";

type SeriesDef = { key: string; name: string; color?: string };
type BarRow = Record<string, string | number>;
type PieRow = { name: string; value: number };

const DEFAULT_COLORS = ["#C9F0F3", "#60BCE8", "#34D399", "#FBBF24", "#818CF8", "#F87171"];

export function ChartDataEditor({
  element,
  onChangeMeta,
}: {
  element: StudioElement;
  onChangeMeta: (nextMeta: Record<string, unknown>) => void;
}) {
  const meta = (element.meta || {}) as Record<string, unknown>;

  if (element.type === "statistics_card") {
    return (
      <div className="space-y-2.5 rounded-lg border border-slate-700/80 bg-slate-800/40 p-2.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
          KPI Card Data
        </div>
        <div>
          <label className="mb-1 block text-slate-400">Value</label>
          <input
            type="text"
            value={String(meta.value ?? "")}
            onChange={(e) => onChangeMeta({ ...meta, value: e.target.value })}
            placeholder="e.g. 44.0 LPA"
            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-slate-400">Caption</label>
          <input
            type="text"
            value={String(meta.caption ?? "")}
            onChange={(e) => onChangeMeta({ ...meta, caption: e.target.value })}
            placeholder="e.g. On-Campus Record"
            className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>
    );
  }

  if (element.type === "pie_chart" || element.type === "donut_chart") {
    const rows: PieRow[] = Array.isArray(meta.rows)
      ? (meta.rows as PieRow[]).map((r) => ({
          name: String(r?.name ?? ""),
          value: Number(r?.value ?? 0),
        }))
      : [];

    const updateRow = (idx: number, patch: Partial<PieRow>) => {
      const next = rows.map((r, i) => (i === idx ? { ...r, ...patch } : r));
      onChangeMeta({ ...meta, rows: next });
    };
    const addRow = () => {
      onChangeMeta({
        ...meta,
        rows: [...rows, { name: `Slice ${rows.length + 1}`, value: 10 }],
      });
    };
    const removeRow = (idx: number) => {
      onChangeMeta({ ...meta, rows: rows.filter((_, i) => i !== idx) });
    };

    return (
      <div className="space-y-2.5 rounded-lg border border-slate-700/80 bg-slate-800/40 p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            {element.type === "donut_chart" ? "Donut Slices" : "Pie Slices"} ({rows.length})
          </span>
          <button
            type="button"
            onClick={addRow}
            className="inline-flex items-center gap-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/30"
          >
            <Plus className="h-3 w-3" /> Add slice
          </button>
        </div>

        <div className="space-y-1.5">
          {rows.map((row, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="text"
                value={row.name}
                onChange={(e) => updateRow(idx, { name: e.target.value })}
                aria-label={`Slice ${idx + 1} label`}
                className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white focus:border-cyan-400 focus:outline-none"
              />
              <input
                type="number"
                step="any"
                value={row.value}
                onChange={(e) =>
                  updateRow(idx, { value: e.target.value === "" ? 0 : Number(e.target.value) })
                }
                aria-label={`Slice ${idx + 1} value`}
                className="w-16 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[11px] text-white focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeRow(idx)}
                className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
                title="Remove slice"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (element.type === "bar_chart") {
    const xKey = String(meta.x_key || "label");
    const series: SeriesDef[] =
      Array.isArray(meta.series) && meta.series.length > 0
        ? (meta.series as SeriesDef[]).map((s, i) => ({
            key: String(s?.key || `series_${i + 1}`),
            name: String(s?.name || s?.key || `Series ${i + 1}`),
            color: s?.color || DEFAULT_COLORS[i % DEFAULT_COLORS.length],
          }))
        : [{ key: "count", name: "Value", color: DEFAULT_COLORS[0] }];
    const rows: BarRow[] = Array.isArray(meta.rows)
      ? (meta.rows as BarRow[]).map((r) => ({ ...r }))
      : [];

    const updateSeries = (idx: number, patch: Partial<SeriesDef>) => {
      const next = series.map((s, i) => (i === idx ? { ...s, ...patch } : s));
      onChangeMeta({ ...meta, x_key: xKey, series: next, rows });
    };
    const addSeries = () => {
      const key = `series_${Date.now().toString(36).slice(-4)}`;
      const nextSeries = [
        ...series,
        {
          key,
          name: `Bar ${series.length + 1}`,
          color: DEFAULT_COLORS[series.length % DEFAULT_COLORS.length],
        },
      ];
      const nextRows = rows.map((r) => ({ ...r, [key]: 0 }));
      onChangeMeta({ ...meta, x_key: xKey, series: nextSeries, rows: nextRows });
    };
    const removeSeries = (idx: number) => {
      if (series.length <= 1) return;
      const removedKey = series[idx].key;
      const nextSeries = series.filter((_, i) => i !== idx);
      const nextRows = rows.map((r) => {
        const copy = { ...r };
        delete copy[removedKey];
        return copy;
      });
      onChangeMeta({ ...meta, x_key: xKey, series: nextSeries, rows: nextRows });
    };

    const updateCell = (rowIdx: number, key: string, raw: string, isNumeric: boolean) => {
      const nextRows = rows.map((r, i) => {
        if (i !== rowIdx) return r;
        return {
          ...r,
          [key]: isNumeric ? (raw === "" ? 0 : Number(raw)) : raw,
        };
      });
      onChangeMeta({ ...meta, x_key: xKey, series, rows: nextRows });
    };
    const addRow = () => {
      const newRow: BarRow = { [xKey]: `Bar ${rows.length + 1}` };
      for (const s of series) newRow[s.key] = 0;
      onChangeMeta({ ...meta, x_key: xKey, series, rows: [...rows, newRow] });
    };
    const removeRow = (rowIdx: number) => {
      onChangeMeta({
        ...meta,
        x_key: xKey,
        series,
        rows: rows.filter((_, i) => i !== rowIdx),
      });
    };

    return (
      <div className="space-y-3 rounded-lg border border-slate-700/80 bg-slate-800/40 p-2.5">
        {/* Series editor */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              Bar Series ({series.length})
            </span>
            <button
              type="button"
              onClick={addSeries}
              className="inline-flex items-center gap-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/30"
            >
              <Plus className="h-3 w-3" /> Add series
            </button>
          </div>
          {series.map((s, idx) => (
            <div key={s.key} className="flex items-center gap-1.5">
              <input
                type="color"
                value={s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length]}
                onChange={(e) => updateSeries(idx, { color: e.target.value })}
                aria-label={`${s.name} color`}
                className="h-6 w-6 shrink-0 cursor-pointer rounded border border-slate-700 bg-slate-900"
              />
              <input
                type="text"
                value={s.name}
                onChange={(e) => updateSeries(idx, { name: e.target.value })}
                aria-label={`Series ${idx + 1} name`}
                className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-white focus:border-cyan-400 focus:outline-none"
              />
              {series.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSeries(idx)}
                  className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
                  title="Remove series"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Rows editor */}
        <div className="space-y-2 border-t border-slate-700/70 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              Bar Groups / Years ({rows.length})
            </span>
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-1 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300 hover:bg-cyan-500/30"
            >
              <Plus className="h-3 w-3" /> Add bar
            </button>
          </div>
          {rows.map((row, rIdx) => (
            <div
              key={rIdx}
              className="space-y-1 rounded border border-slate-700/70 bg-slate-900/70 p-2"
            >
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={String(row[xKey] ?? "")}
                  onChange={(e) => updateCell(rIdx, xKey, e.target.value, false)}
                  aria-label={`Bar ${rIdx + 1} label`}
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[11px] font-semibold text-white focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeRow(rIdx)}
                  className="rounded p-0.5 text-rose-400 hover:bg-rose-500/20"
                  title="Remove bar"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {series.map((s) => (
                  <label key={s.key} className="block">
                    <span className="mb-0.5 block truncate text-[9px] text-slate-400">
                      {s.name}
                    </span>
                    <input
                      type="number"
                      step="any"
                      value={row[s.key] ?? 0}
                      onChange={(e) => updateCell(rIdx, s.key, e.target.value, true)}
                      aria-label={`${String(row[xKey] ?? rIdx + 1)} ${s.name}`}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
