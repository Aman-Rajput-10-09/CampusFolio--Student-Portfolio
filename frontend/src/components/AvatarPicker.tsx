import { Check, RotateCcw, Shuffle } from "lucide-react";
import { AVATAR_PRESETS, getRandomAvatar } from "../lib/avatars";

interface AvatarPickerProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  title?: string;
  compact?: boolean;
  allowReset?: boolean;
}

export function AvatarPicker({
  value,
  onChange,
  title = "Or pick an illustrated avatar",
  compact = false,
  allowReset = true,
}: AvatarPickerProps) {
  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">{title}</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onChange(getRandomAvatar(value))}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
          >
            <Shuffle className="h-3 w-3" />
            Random
          </button>
          {allowReset && value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              Auto
            </button>
          )}
        </div>
      </div>

      <div
        className={
          compact
            ? "grid grid-cols-6 gap-2"
            : "grid grid-cols-4 gap-2.5 sm:grid-cols-6"
        }
      >
        {AVATAR_PRESETS.map((preset) => {
          const selected = value === preset.url;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange(preset.url)}
              aria-label={`Choose ${preset.label} avatar`}
              aria-pressed={selected}
              className={
                "group relative flex flex-col items-center rounded-xl border p-1.5 transition focus:outline-none focus:ring-2 focus:ring-brand-500 " +
                (selected
                  ? "border-brand-600 bg-brand-50 shadow-sm ring-1 ring-brand-500"
                  : "border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50")
              }
            >
              <img
                src={preset.url}
                alt={preset.label}
                className={
                  compact
                    ? "h-10 w-10 rounded-full object-cover"
                    : "h-12 w-12 rounded-full object-cover"
                }
              />
              {selected && (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white shadow ring-2 ring-white">
                  <Check className="h-3 w-3" />
                </span>
              )}
              {!compact && (
                <span className="mt-1 text-[10px] font-medium text-slate-600">
                  {preset.label}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
