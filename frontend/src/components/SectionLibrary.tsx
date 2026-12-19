import { useState } from "react";
import type { Catalog } from "../pages/ContributionsPage";

type Props = {
  catalog: Catalog;
  counts: Record<string, number>;
  omitted: string[];
  onChange: (sections: string[]) => void;
  onAdd: (name: string) => void;
};

export function SectionLibrary({ catalog, counts, omitted, onChange, onAdd }: Props) {
  const [search, setSearch] = useState("");
  const names = Object.keys(catalog);
  const matches = names.filter(name => [name, catalog[name].group, ...catalog[name].fields]
    .join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const groups = [...new Set(Object.values(catalog).map(item => item.group))];
  const sectionsWithContent = names.filter(name => counts[name] && !omitted.includes(name));
  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <h3 className="font-bold">Section library · {names.length} layouts and topics</h3>
      <p className="mt-1 text-xs text-slate-600">
        {sectionsWithContent.length} sections ready. Clear a checkbox to leave a section out.
        Empty sections won’t print. Use Add story to fill a template.
      </p>
      <div className="my-3 flex flex-wrap items-center gap-3 text-xs font-semibold text-brand-700">
        <input type="search" aria-label="Search sections and fields" className="input-field min-w-36 flex-1" placeholder="Try grants or clubs…"
          onKeyDown={e => { if (e.key === "Enter") e.preventDefault(); }} value={search}
          onChange={e => setSearch(e.target.value)} />
        <button type="button" onClick={() => onChange([])}>Select all</button>
        <button type="button" onClick={() => onChange(names)}>Clear all</button>
      </div>
      {search && <p className="mb-2 text-sm" role="status">
        {matches.length ? matches.length + " matching sections. Select all and Clear all affect the full library." : "No matching sections. Try a shorter term."}
        <button type="button" className="ml-2 text-brand-700 underline" onClick={() => setSearch("")}>Clear search</button>
      </p>}
      {groups.map(group => {
        const entries = matches.filter(name => catalog[name].group === group);
        if (!entries.length) return null;
        return (
          <details key={group + !!search} open={!!search} className="mb-1 rounded-lg border bg-white p-3">
            <summary className="cursor-pointer text-sm font-semibold">
              {group} · {entries.filter(name => !omitted.includes(name)).length}/{entries.length}
            </summary>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {entries.map(name => {
                const item = catalog[name];
                const enabled = !omitted.includes(name);
                return (
                  <div key={name} className={`rounded-lg border p-2.5 ${enabled ? "border-brand-200 bg-brand-50/40" : "border-slate-200"}`}>
                    <label className="flex items-start gap-2 text-sm font-medium">
                      <input type="checkbox" className="mt-1" checked={enabled}
                        onChange={() => onChange(enabled ? [...omitted, name] : omitted.filter(s => s !== name))} />
                      {name}
                    </label>
                    <p className="my-1 text-xs text-slate-500">{item.fields.join(" · ") || "From active profiles"}</p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="capitalize">{item.layout} · {counts[name] || 0} ready</span>
                      {item.fields.length > 0 && <button type="button" className="font-semibold text-brand-700"
                        aria-label={`Add story to ${name}`} onClick={() => onAdd(name)}>+ Add story</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}
    </section>
  );
}
