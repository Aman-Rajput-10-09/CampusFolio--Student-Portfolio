import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

export type Catalog = Record<string, { group: string; layout: string; fields: string[] }>;
type Draft = {
  id?: string; version?: number; academic_year: string; section: string;
  credit: string; title: string; body: string; details: Record<string, string>; evidence: string;
};
type Entry = Draft & {
  id: string; version: number; department: string; status: string; feedback: string;
};
type Dashboard = { catalog: Catalog; entries: { entry: Entry; author: string }[] };
const groups = ["Club Coordinator", "Research Scholar"];
const states = ["submitted", "approved", "returned", "draft"];
const blank = (section: string, year = "2026-27"): Draft => ({
  section, academic_year: year, title: "", credit: "", details: {}, body: "", evidence: "",
});

export function ContributionsPage() {
  const admin = useAuth().user?.role === "admin";
  const [data, setData] = useState<Dashboard>({ catalog: {}, entries: [] });
  const [group, setGroup] = useState(groups[0]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState(admin ? "submitted" : "");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    try { setData(await apiRequest<Dashboard>("/submissions")); }
    catch (err) { setError((err as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const sections = Object.keys(data.catalog).filter(name => data.catalog[name].group === group);
  const rows = data.entries.filter(({ entry }) => admin || sections.includes(entry.section));
  const visible = rows.filter(({ entry, author }) => (!status || entry.status === status) &&
    [author, entry.department, entry.academic_year, entry.section, entry.title, entry.credit]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const save = async (path: string, method: string, payload: object, message: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiRequest(path, { method, body: JSON.stringify(payload) });
      setNotice(message);
      setDraft(null);
      if (!admin) { setStatus(""); setSearch(""); }
      setNotes({});
      await load();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };

  return (
    <Layout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Annual newsletter</p>
          <h1 className="text-2xl font-bold">{admin ? "Submission review" : "My contributions"}</h1>
        </div>
        {admin ? <Link className="btn-primary" to="/admin/newsletters">Newsletter editions</Link> :
          <div className="flex flex-wrap gap-2">{groups.map(name =>
            <button key={name} disabled={!!draft} className={group === name ? "btn-primary" : "btn-secondary"}
              onClick={() => { setGroup(name); setStatus(""); setSearch(""); setNotice(""); }}>{name}</button>)}</div>}
      </div>
      {admin && <p className="mb-5 rounded-xl bg-brand-50 p-4 text-sm">
        Check names, dates and evidence. <b>Approve</b> makes a story available when building an issue for that department and year.
        To request edits, write feedback and choose <b>Return for changes</b>. Existing editions stay unchanged.
      </p>}
      {!admin && !draft && <div className="mb-6 flex overflow-hidden rounded-2xl bg-slate-900 text-white">
        <div className="flex-1 p-6">
          <h2 className="text-xl font-bold">{group} dashboard</h2>
          <p className="my-3 max-w-lg text-sm text-slate-200">{group === groups[0]
            ? "Share club events, competitions and community work. Credit the people who made it happen."
            : "Document research milestones, papers, innovations and awards. Include supervisors and collaborators."}</p>
          {!draft && <button className="btn-primary" disabled={!sections.length}
            onClick={() => { setNotice(""); setDraft(blank(sections[0])); }}>New contribution</button>}
        </div>
        <img alt="" className="hidden w-2/5 object-cover sm:block" src={group === groups[0] ? "/assets/clubs-print.png" : "/assets/research-print.png"} />
      </div>}
      {error && <p role="alert" className="mb-3 rounded bg-rose-50 p-3 text-rose-800">{error}</p>}
      {notice && <p role="status" className="mb-3 rounded bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
      {draft && <form className="card mx-auto max-w-3xl space-y-4 p-6 text-sm" onSubmit={e => {
        e.preventDefault();
        const submit = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "submit";
        if (submit && (!draft.credit.trim() || !draft.body.trim())) {
          setError("Add credit and a story before submitting."); return;
        }
        save(draft.id ? `/submissions/${draft.id}` : "/submissions", draft.id ? "PUT" : "POST",
          { ...draft, id: undefined, status: submit ? "submitted" : "draft" },
          submit ? "Sent for editorial review." : "Draft saved.");
      }}>
        <h2 className="text-lg font-bold">Write your {group === groups[0] ? "club report" : "research story"}</h2>
        <p className="rounded-xl bg-brand-50 p-3">Choose a section first. Save a draft with a headline and academic year.
          To submit, add <b>{data.catalog[draft.section].fields[0]}</b> and a story. Use names and details suitable for print.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>Section<select className="input-field" value={draft.section}
            onChange={e => {
              if (Object.values(draft.details).some(Boolean) && !window.confirm("Changing section clears the extra fields for this section. Keep the headline, credit and story and continue?")) return;
              setDraft({ ...draft, section: e.target.value, details: {} });
            }}>
            {sections.map(name => <option key={name}>{name}</option>)}</select></label>
          <label>Academic year<input required minLength={4} maxLength={40} className="input-field"
            value={draft.academic_year} onChange={e => setDraft({ ...draft, academic_year: e.target.value })} /></label>
        </div>
        <label className="block">Headline<input required maxLength={200} className="input-field"
          value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          {data.catalog[draft.section].fields.map((field, index) => <label key={field}>{field}
            <input className="input-field" maxLength={index ? 120 : 220}
              value={index ? draft.details[field] || "" : draft.credit}
              onChange={e => setDraft(index ? { ...draft, details: { ...draft.details, [field]: e.target.value } }
                : { ...draft, credit: e.target.value })} /></label>)}
        </div>
        <label className="block">Story<textarea className="input-field" rows={6} maxLength={8000}
          placeholder={group === groups[0] ? "On 12 March, our robotics club hosted a workshop. Teams built…" : "Our team studied… We found… The results were presented at…"}
          value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} /></label>
        <label className="block">Evidence link for the reviewer (optional)<input className="input-field"
          placeholder="https://… event report, paper or announcement" type="url" maxLength={500} value={draft.evidence} onChange={e => setDraft({ ...draft, evidence: e.target.value })} /></label>
        <p className="text-xs text-slate-600">Your profile department determines the edition. Submitted stories are locked until an editor returns them.</p>
        <div className="flex flex-wrap gap-3">
          <button className="btn-secondary" type="button" disabled={busy} onClick={() => { setDraft(null); setError(""); }}>Cancel</button>
          <button className="btn-secondary" disabled={busy} value="draft">Save draft</button>
          <button className="btn-primary" disabled={busy} value="submit">Submit for review</button>
        </div>
      </form>}
      {!draft && <>
        {!admin && <details className="mb-4 text-sm text-slate-700">
          <summary className="cursor-pointer font-semibold">What happens after I submit?</summary>
          <p className="mt-2">Submitted stories wait for review. If returned, read the feedback, edit and submit again. Approved stories can be selected for the annual issue. The editor decides what appears in print.</p>
        </details>}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {["", ...states.filter(s => !admin || s !== "draft")].map(s =>
            <button key={s} className={status === s ? "btn-primary capitalize" : "btn-secondary capitalize"}
              onClick={() => setStatus(s)}>{s || "All"} ({rows.filter(({ entry }) => !s || entry.status === s).length})</button>)}
          <input className="input-field sm:!w-72" placeholder="Search name, department, year…" value={search} onChange={e => setSearch(e.target.value)} />
          <button className="btn-secondary" onClick={load}>Refresh</button>
        </div>
        {!visible.length && <div className="card p-8 text-center text-slate-600">{search || status ? "No stories match these filters." : admin ? "There are no submissions yet." : "Use New contribution to start your first story here."}
          {(search || status) && <button className="ml-2 text-brand-700 underline" onClick={() => { setStatus(""); setSearch(""); }}>Show all stories</button>}</div>}
        <div className="grid items-start gap-4 lg:grid-cols-2">{visible.map(({ entry, author }) =>
          <article key={entry.id} className="card min-w-0 space-y-3 break-words p-5 text-sm">
            <div className="flex justify-between gap-2 text-xs font-semibold text-brand-700">
              <span>{entry.section} · {entry.academic_year}</span><span className="uppercase">{entry.status}</span>
            </div>
            <h2 className="text-lg font-bold">{entry.title}</h2>
            <p>{entry.credit}</p>
            <p className="text-xs text-slate-500">Submitted by {author} · {entry.department}</p>
            {Object.entries(entry.details).map(([label, value]) => <p key={label}><b>{label}</b> · {value}</p>)}
            <p className="max-h-72 overflow-y-auto whitespace-pre-line">{entry.body}</p>
            {entry.evidence && <a href={entry.evidence} target="_blank" rel="noopener noreferrer"
              className="block break-all text-brand-700 underline">{entry.evidence}</a>}
            {entry.feedback && <p className="rounded bg-amber-50 p-3">Editor feedback · {entry.feedback}</p>}
            {!admin && ["draft", "returned"].includes(entry.status) && <button className="btn-secondary" onClick={() => {
              const { id, version, section, academic_year, credit, title, body, details, evidence } = entry;
              setDraft({ id, version, section, academic_year, credit, title, body, details, evidence });
              setError(""); setNotice("");
            }}>Edit contribution</button>}
            {admin && ["approved", "submitted"].includes(entry.status) && <>
              <label className="block">Feedback for the author<textarea placeholder="Feedback required when returning" maxLength={1200} className="input-field"
                value={notes[entry.id] || ""} onChange={e => setNotes({ ...notes, [entry.id]: e.target.value })} /></label>
              <div className="flex gap-2">
                {(entry.status === "submitted" ? ["approved", "returned"] : ["returned"]).map(choice =>
                  <button key={choice} disabled={busy || (choice === "returned" && !notes[entry.id]?.trim())}
                    className={choice === "approved" ? "btn-primary" : "btn-secondary"}
                    onClick={() => save(`/submissions/${entry.id}/review`, "PATCH",
                      { status: choice, feedback: notes[entry.id] || "", version: entry.version },
                      choice === "approved" ? "Available for annual review." : "Returned for revision.")}>
                    {choice === "approved" ? "Approve" : "Return for changes"}
                  </button>)}
              </div>
            </>}
          </article>)}</div>
      </>}
    </Layout>
  );
}
