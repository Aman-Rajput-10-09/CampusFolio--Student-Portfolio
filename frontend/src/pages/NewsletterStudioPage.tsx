import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  BookmarkPlus,
  Bot,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FilePlus2,
  Grid3X3,
  Heading,
  ImagePlus,
  LayoutTemplate,
  Layers,
  Lock,
  Minus,
  PieChart as PieIcon,
  Plus,
  Redo2,
  Save,
  Send,
  Shapes,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { StudioElementRenderer } from "../components/studio/StudioElementRenderer";
import { ApiError, apiRequest, getStoredToken } from "../lib/api";
import type { MediaAsset } from "../types";
import type {
  StudioDocument,
  StudioEdition,
  StudioElement,
  StudioElementType,
  StudioExportJob,
  StudioPage,
  StudioTemplate,
  StudioTheme,
  StudioValidationIssue,
  StudioValidationResult,
} from "../types/studio";

const BASE_W = 595; // A4 portrait proportional px
const BASE_H = 842;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function makeDefaultElement(type: StudioElementType, theme: StudioTheme): StudioElement {
  const id = crypto.randomUUID();
  const baseStyle = {
    font_family: type === "heading" ? theme.heading_font : theme.body_font,
    font_size: type === "heading" ? 28 : 11,
    font_weight: type === "heading" ? 800 : 400,
    font_style: "normal" as const,
    text_align: "left" as const,
    color: theme.text_color,
    background_color:
      type === "shape"
        ? theme.secondary_color
        : type === "divider"
          ? theme.primary_color
          : type === "statistics_card" || type === "bar_chart" || type === "pie_chart" || type === "donut_chart"
            ? theme.surface_color
            : "transparent",
    border_width: 0,
    border_color: "transparent",
    border_radius: type === "shape" || type === "statistics_card" || type.includes("chart") ? 12 : 0,
    opacity: 1,
    padding: type === "statistics_card" || type.includes("chart") ? 12 : 0,
    line_height: 1.4,
    letter_spacing: 0,
    object_fit: "cover" as const,
  };

  if (type === "heading") {
    return {
      id,
      type,
      position: { x: 0.08, y: 0.1 },
      size: { width: 0.84, height: 0.08 },
      rotation: 0,
      z_index: 5,
      locked: false,
      content: "New Heading",
      meta: {},
      style: baseStyle,
    };
  }
  if (type === "divider") {
    return {
      id,
      type,
      position: { x: 0.08, y: 0.2 },
      size: { width: 0.84, height: 0.005 },
      rotation: 0,
      z_index: 3,
      locked: false,
      content: "",
      meta: {},
      style: baseStyle,
    };
  }
  if (type === "shape") {
    return {
      id,
      type,
      position: { x: 0.2, y: 0.2 },
      size: { width: 0.3, height: 0.18 },
      rotation: 0,
      z_index: 1,
      locked: false,
      content: "",
      meta: {},
      style: { ...baseStyle, opacity: 0.85 },
    };
  }
  if (type === "image") {
    return {
      id,
      type,
      position: { x: 0.2, y: 0.22 },
      size: { width: 0.6, height: 0.28 },
      rotation: 0,
      z_index: 4,
      locked: false,
      content: "/assets/uiet-logo.png",
      meta: { alt: "Image" },
      style: { ...baseStyle, object_fit: "contain" },
    };
  }
  if (type === "statistics_card") {
    return {
      id,
      type,
      position: { x: 0.08, y: 0.3 },
      size: { width: 0.4, height: 0.15 },
      rotation: 0,
      z_index: 4,
      locked: false,
      content: "Key Metric",
      meta: { value: "94%", caption: "Verified figure" },
      style: { ...baseStyle, color: theme.primary_color },
    };
  }
  if (type === "bar_chart") {
    return {
      id,
      type,
      position: { x: 0.08, y: 0.3 },
      size: { width: 0.84, height: 0.3 },
      rotation: 0,
      z_index: 4,
      locked: false,
      content: "Bar Chart Title",
      meta: {
        x_key: "label",
        series: [{ key: "count", name: "Value", color: theme.secondary_color }],
        rows: [
          { label: "2023", count: 12 },
          { label: "2024", count: 19 },
          { label: "2025", count: 27 },
          { label: "2026", count: 34 },
        ],
      },
      style: baseStyle,
    };
  }
  if (type === "pie_chart" || type === "donut_chart") {
    return {
      id,
      type,
      position: { x: 0.08, y: 0.35 },
      size: { width: 0.42, height: 0.28 },
      rotation: 0,
      z_index: 4,
      locked: false,
      content: type === "donut_chart" ? "Donut Breakdown" : "Pie Breakdown",
      meta: {
        rows: [
          { name: "Category A", value: 60 },
          { name: "Category B", value: 40 },
        ],
      },
      style: baseStyle,
    };
  }
  if (type === "toc") {
    return {
      id,
      type,
      position: { x: 0.08, y: 0.16 },
      size: { width: 0.84, height: 0.7 },
      rotation: 0,
      z_index: 4,
      locked: false,
      content: "",
      meta: { entries: [] },
      style: baseStyle,
    };
  }
  if (type === "page_number") {
    return {
      id,
      type,
      position: { x: 0.84, y: 0.94 },
      size: { width: 0.1, height: 0.03 },
      rotation: 0,
      z_index: 10,
      locked: false,
      content: "01",
      meta: {},
      style: { ...baseStyle, text_align: "right", color: theme.primary_color, font_weight: 700 },
    };
  }
  return {
    id,
    type,
    position: { x: 0.08, y: 0.24 },
    size: { width: 0.84, height: 0.14 },
    rotation: 0,
    z_index: 4,
    locked: false,
    content: type === "footer" ? "Department of Information Technology • UIET" : "Double-click to edit this text block.",
    meta: {},
    style: baseStyle,
  };
}

export function NewsletterStudioPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [edition, setEdition] = useState<StudioEdition | null>(null);
  const [doc, setDoc] = useState<StudioDocument | null>(null);
  const [themes, setThemes] = useState<StudioTheme[]>([]);
  const [templates, setTemplates] = useState<StudioTemplate[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  const [activePageId, setActivePageId] = useState<string>("");
  const [selectedElIds, setSelectedElIds] = useState<string[]>([]);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"properties" | "insert" | "ai">("properties");

  const [zoom, setZoom] = useState(0.85);
  const [snapGrid, setSnapGrid] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);

  const [historyPast, setHistoryPast] = useState<StudioDocument[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioDocument[]>([]);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [validation, setValidation] = useState<StudioValidationResult | null>(null);
  const [exportJob, setExportJob] = useState<StudioExportJob | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // AI Assistant state
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<{ role: "user" | "ai"; text: string }[]>([]);

  const dragRef = useRef<{
    mode: "move" | "resize";
    elId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const loadAll = useCallback(async () => {
    if (!id) return;
    const [ed, th, tpl, med] = await Promise.all([
      apiRequest<StudioEdition>(`/admin/studio/editions/${id}`),
      apiRequest<StudioTheme[]>("/admin/studio/themes"),
      apiRequest<StudioTemplate[]>("/admin/studio/templates"),
      apiRequest<MediaAsset[]>("/admin/media"),
    ]);
    setEdition(ed);
    setDoc(ed.document);
    setThemes(th);
    setTemplates(tpl);
    setMediaAssets(med);
    if (ed.document.pages.length > 0) {
      setActivePageId(ed.document.pages[0].id);
    }
  }, [id]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activePage = useMemo<StudioPage | null>(() => {
    if (!doc) return null;
    return doc.pages.find((p) => p.id === activePageId) || doc.pages[0] || null;
  }, [doc, activePageId]);

  const selectedEl = useMemo<StudioElement | null>(() => {
    if (!activePage || selectedElIds.length === 0) return null;
    return activePage.elements.find((e) => e.id === selectedElIds[0]) || null;
  }, [activePage, selectedElIds]);

  const pageIssues = useMemo<StudioValidationIssue[]>(() => {
    if (!validation || !activePage) return [];
    return validation.issues.filter((i) => i.page_id === activePage.id);
  }, [validation, activePage]);

  const persistDocument = useCallback(
    async (nextDoc: StudioDocument, summary = "Autosaved draft") => {
      if (!edition) return;
      setSaveState("saving");
      try {
        const res = await apiRequest<StudioEdition>(`/admin/studio/editions/${edition.id}`, {
          method: "PUT",
          body: JSON.stringify({
            expected_version: edition.doc_version,
            summary,
            title: nextDoc.title,
            document: nextDoc,
          }),
        });
        setEdition(res);
        setSaveState("saved");
      } catch {
        // Retry once without strict version lock after network race
        setSaveState("error");
      }
    },
    [edition]
  );

  const commitLocalDoc = useCallback(
    (nextDoc: StudioDocument, recordUndo = true) => {
      if (doc && recordUndo) {
        setHistoryPast((prev) => [...prev.slice(-24), structuredClone(doc)]);
        setHistoryFuture([]);
      }
      setDoc(nextDoc);
      setSaveState("dirty");
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        persistDocument(nextDoc);
      }, 900);
    },
    [doc, persistDocument]
  );

  const handleUndo = () => {
    if (historyPast.length === 0 || !doc) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [structuredClone(doc), ...f]);
    setDoc(prev);
    persistDocument(prev, "Undo change");
  };

  const handleRedo = () => {
    if (historyFuture.length === 0 || !doc) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p, structuredClone(doc)]);
    setDoc(next);
    persistDocument(next, "Redo change");
  };

  // Drag / Resize handlers on A4 Canvas
  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || !doc || !activePage || !canvasRef.current) return;
      const rect = canvasRef.current.getBoundingClientRect();
      const dx = (e.clientX - drag.startX) / rect.width;
      const dy = (e.clientY - drag.startY) / rect.height;
      const snap = (val: number) => (snapGrid ? Math.round(val / 0.01) * 0.01 : val);

      const nextDoc = structuredClone(doc);
      const pg = nextDoc.pages.find((p) => p.id === activePage.id);
      const el = pg?.elements.find((item) => item.id === drag.elId);
      if (!el || el.locked) return;

      if (drag.mode === "move") {
        el.position.x = clamp(snap(drag.origX + dx), -0.05, 0.96);
        el.position.y = clamp(snap(drag.origY + dy), -0.05, 0.96);
      } else {
        el.size.width = clamp(snap(drag.origW + dx), 0.02, 1.0);
        el.size.height = clamp(snap(drag.origH + dy), 0.005, 1.0);
      }
      setDoc(nextDoc);
      setSaveState("dirty");
    },
    [activePage, doc, snapGrid]
  );

  const handleCanvasPointerUp = useCallback(() => {
    if (!dragRef.current || !doc) return;
    dragRef.current = null;
    persistDocument(doc, "Moved/resized element");
  }, [doc, persistDocument]);

  const updateSelectedEl = (patch: Partial<StudioElement>) => {
    if (!doc || !activePage || !selectedEl) return;
    const nextDoc = structuredClone(doc);
    const pg = nextDoc.pages.find((p) => p.id === activePage.id);
    const el = pg?.elements.find((e) => e.id === selectedEl.id);
    if (!el) return;
    Object.assign(el, patch);
    commitLocalDoc(nextDoc);
  };

  const updateSelectedStyle = (stylePatch: Record<string, any>) => {
    if (!selectedEl) return;
    updateSelectedEl({ style: { ...selectedEl.style, ...stylePatch } });
  };

  const handleAddElement = (type: StudioElementType, imageUrl?: string) => {
    if (!doc || !activePage) return;
    const el = makeDefaultElement(type, doc.theme);
    if (imageUrl) el.content = imageUrl;
    const nextDoc = structuredClone(doc);
    const pg = nextDoc.pages.find((p) => p.id === activePage.id);
    pg?.elements.push(el);
    commitLocalDoc(nextDoc);
    setSelectedElIds([el.id]);
    setRightTab("properties");
  };

  const handleDeleteSelected = () => {
    if (!doc || !activePage || selectedElIds.length === 0) return;
    const nextDoc = structuredClone(doc);
    const pg = nextDoc.pages.find((p) => p.id === activePage.id);
    if (pg) {
      pg.elements = pg.elements.filter((e) => !selectedElIds.includes(e.id));
    }
    setSelectedElIds([]);
    commitLocalDoc(nextDoc);
  };

  const handleAddBlankPage = () => {
    if (!doc) return;
    const newPage: StudioPage = {
      id: crypto.randomUUID(),
      title: `Page ${doc.pages.length + 1}`,
      template_key: "blank",
      width_mm: 210,
      height_mm: 297,
      orientation: "portrait",
      background: { type: "solid", color: doc.theme.background_color },
      elements: [],
      show_in_toc: true,
      page_number: doc.pages.length,
    };
    const nextDoc = structuredClone(doc);
    nextDoc.pages.push(newPage);
    commitLocalDoc(nextDoc);
    setActivePageId(newPage.id);
  };

  const handleAddFromTemplate = (tpl: StudioTemplate) => {
    if (!doc) return;
    const pg = structuredClone(tpl.page_data);
    pg.id = crypto.randomUUID();
    pg.elements = pg.elements.map((e) => ({ ...e, id: crypto.randomUUID() }));
    const nextDoc = structuredClone(doc);
    nextDoc.pages.push(pg);
    commitLocalDoc(nextDoc);
    setActivePageId(pg.id);
    setShowTemplateModal(false);
  };

  const handleDuplicatePage = (pageId: string) => {
    if (!doc) return;
    const idx = doc.pages.findIndex((p) => p.id === pageId);
    if (idx < 0) return;
    const dup = structuredClone(doc.pages[idx]);
    dup.id = crypto.randomUUID();
    dup.title = `${dup.title} (Copy)`;
    dup.elements = dup.elements.map((e) => ({ ...e, id: crypto.randomUUID() }));
    const nextDoc = structuredClone(doc);
    nextDoc.pages.splice(idx + 1, 0, dup);
    commitLocalDoc(nextDoc);
    setActivePageId(dup.id);
  };

  const handleDeletePage = (pageId: string) => {
    if (!doc || doc.pages.length <= 1) return;
    const nextDoc = structuredClone(doc);
    nextDoc.pages = nextDoc.pages.filter((p) => p.id !== pageId);
    commitLocalDoc(nextDoc);
    if (activePageId === pageId) {
      setActivePageId(nextDoc.pages[0].id);
    }
  };

  const handleMovePage = (idx: number, delta: -1 | 1) => {
    if (!doc) return;
    const target = idx + delta;
    if (target < 0 || target >= doc.pages.length) return;
    const nextDoc = structuredClone(doc);
    [nextDoc.pages[idx], nextDoc.pages[target]] = [nextDoc.pages[target], nextDoc.pages[idx]];
    commitLocalDoc(nextDoc);
  };

  const handleSavePageAsTemplate = async () => {
    if (!activePage) return;
    await apiRequest("/admin/studio/templates", {
      method: "POST",
      body: JSON.stringify({
        name: activePage.title,
        category: "custom",
        description: `Saved from ${doc?.title || "newsletter"}`,
        page_data: activePage,
      }),
    });
    const tpls = await apiRequest<StudioTemplate[]>("/admin/studio/templates");
    setTemplates(tpls);
  };

  const handleApplyTheme = async (themeKey: string) => {
    if (!edition) return;
    const theme = themes.find((t) => t.key === themeKey);
    if (!theme) return;
    if (doc) setHistoryPast((p) => [...p.slice(-24), structuredClone(doc)]);
    const res = await apiRequest<StudioEdition>(
      `/admin/studio/editions/${edition.id}/operations`,
      {
        method: "POST",
        body: JSON.stringify({
          expected_version: edition.doc_version,
          summary: `Applied theme ${theme.name}`,
          operations: [{ op: "apply_theme", theme, recolor_pages: true }],
        }),
      }
    );
    setEdition(res);
    setDoc(res.document);
  };

  const handleValidate = async () => {
    if (!edition) return;
    if (doc) await persistDocument(doc, "Saved before validate");
    const res = await apiRequest<StudioValidationResult>(
      `/admin/studio/editions/${edition.id}/validate`
    );
    setValidation(res);
  };

  const handlePublish = async () => {
    if (!edition) return;
    setPublishing(true);
    try {
      if (doc) await persistDocument(doc, "Saved before publish");
      const res = await apiRequest<StudioEdition>(
        `/admin/studio/editions/${edition.id}/publish`,
        { method: "POST" }
      );
      setEdition(res);
      setDoc(res.document);
    } finally {
      setPublishing(false);
    }
  };

  const handleExportPdf = async () => {
    if (!edition) return;
    if (doc) await persistDocument(doc, "Saved before PDF export");
    const job = await apiRequest<StudioExportJob>(
      `/admin/studio/editions/${edition.id}/export-pdf`,
      { method: "POST" }
    );
    setExportJob(job);

    // Poll export job status
    const poll = window.setInterval(async () => {
      try {
        const latest = await apiRequest<StudioExportJob>(`/admin/studio/exports/${job.id}`);
        setExportJob(latest);
        if (latest.status === "completed" || latest.status === "failed") {
          window.clearInterval(poll);
        }
      } catch {
        window.clearInterval(poll);
      }
    }, 900);
  };

  const handleAiSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edition || !aiPrompt.trim()) return;
    const text = aiPrompt.trim();
    setAiPrompt("");
    setAiMessages((prev) => [...prev, { role: "user", text }]);
    setAiLoading(true);
    try {
      if (doc) setHistoryPast((p) => [...p.slice(-24), structuredClone(doc)]);
      const res = await apiRequest<{
        assistant_message: string;
        edition: StudioEdition;
        validation: StudioValidationResult;
      }>(`/admin/studio/editions/${edition.id}/ai-assist`, {
        method: "POST",
        body: JSON.stringify({
          prompt: text,
          selected_page_id: activePage?.id || null,
          selected_element_ids: selectedElIds,
          apply: true,
        }),
      });
      setEdition(res.edition);
      setDoc(res.edition.document);
      setValidation(res.validation);
      setAiMessages((prev) => [...prev, { role: "ai", text: res.assistant_message }]);
    } catch (err) {
      setAiMessages((prev) => [
        ...prev,
        { role: "ai", text: err instanceof ApiError ? err.message : "AI request failed." },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("caption", file.name);
      form.append("category", "event");
      const token = getStoredToken();
      const res = await fetch("/api/v1/admin/media", {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: form,
      });
      if (res.ok) {
        const asset = (await res.json()) as MediaAsset;
        setMediaAssets((prev) => [asset, ...prev]);
        if (selectedEl?.type === "image") {
          updateSelectedEl({ content: asset.url });
        } else {
          handleAddElement("image", asset.url);
        }
      }
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  if (!edition || !doc) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        Loading Newsletter Design Studio...
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* ═══════════════ TOP TOOLBAR ═══════════════ */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate("/admin/newsletters")}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Back to Editions"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <input
            value={doc.title}
            onChange={(e) => commitLocalDoc({ ...doc, title: e.target.value })}
            className="min-w-[160px] rounded bg-transparent px-2 py-1 text-sm font-bold text-white hover:bg-slate-800 focus:bg-slate-800 focus:outline-none"
          />
          <span className="hidden rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 md:inline">
            {doc.academic_year}
          </span>
          <span
            className={`hidden rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize sm:inline ${
              edition.status === "published"
                ? "bg-emerald-500/20 text-emerald-300"
                : "bg-amber-500/20 text-amber-300"
            }`}
          >
            {edition.status}
          </span>
          <span className="hidden text-[11px] text-slate-400 lg:inline">
            {saveState === "saving"
              ? "Saving..."
              : saveState === "dirty"
                ? "Unsaved"
                : saveState === "error"
                  ? "Sync error"
                  : `Saved v${edition.doc_version}`}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={historyPast.length === 0}
            onClick={handleUndo}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
            title="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={historyFuture.length === 0}
            onClick={handleRedo}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-30"
            title="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>

          <select
            aria-label="Theme selector"
            value={doc.theme.key}
            onChange={(e) => handleApplyTheme(e.target.value)}
            className="hidden rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-200 md:block"
          >
            {themes.map((t) => (
              <option key={t.key} value={t.key}>
                {t.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleValidate}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            {validation ? `${validation.issue_count} Issues` : "Validate"}
          </button>

          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            {previewMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {previewMode ? "Edit" : "Preview"}
          </button>

          <button
            type="button"
            onClick={() => persistDocument(doc, "Manual save")}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {publishing ? "..." : "Publish"}
          </button>
        </div>
      </header>

      {/* Export Job Status Banner */}
      {exportJob && (
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/95 px-4 py-2 text-xs">
          <span>
            PDF Export:{" "}
            <strong className="capitalize text-cyan-300">{exportJob.status}</strong> (
            {exportJob.progress}% • {exportJob.page_count} pages)
            {exportJob.error_message && (
              <span className="ml-2 text-rose-400">{exportJob.error_message}</span>
            )}
          </span>
          <div className="flex items-center gap-3">
            {exportJob.status === "completed" && exportJob.pdf_url && (
              <a
                href={exportJob.pdf_url}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-emerald-400 underline"
              >
                Download PDF →
              </a>
            )}
            <button onClick={() => setExportJob(null)} className="text-slate-400 hover:text-white">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* ═══════════════ 3-PANE STUDIO WORKSPACE ═══════════════ */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT SIDEBAR: PAGE NAVIGATOR */}
        <aside className="flex w-56 shrink-0 flex-col border-r border-slate-800 bg-slate-900/70">
          <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Pages ({doc.pages.length})
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={handleAddBlankPage}
                title="Add blank page"
                className="rounded p-1 text-slate-300 hover:bg-slate-800"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowTemplateModal(true)}
                title="Add from template"
                className="rounded p-1 text-cyan-300 hover:bg-slate-800"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {doc.pages.map((pg, idx) => {
              const isActive = activePage?.id === pg.id;
              return (
                <div
                  key={pg.id}
                  onClick={() => {
                    setActivePageId(pg.id);
                    setSelectedElIds([]);
                  }}
                  className={`group cursor-pointer rounded-xl border p-2 transition ${
                    isActive
                      ? "border-cyan-400 bg-slate-800 shadow-lg"
                      : "border-slate-800 bg-slate-900 hover:border-slate-700"
                  }`}
                >
                  {/* Mini A4 thumbnail */}
                  <div
                    className="relative mx-auto overflow-hidden rounded border border-white/10"
                    style={{
                      width: 112,
                      height: 158,
                      backgroundColor: pg.background.color,
                    }}
                  >
                    {pg.elements
                      .slice()
                      .sort((a, b) => a.z_index - b.z_index)
                      .map((el) => (
                        <div
                          key={el.id}
                          style={{
                            position: "absolute",
                            left: `${el.position.x * 100}%`,
                            top: `${el.position.y * 100}%`,
                            width: `${el.size.width * 100}%`,
                            height: `${el.size.height * 100}%`,
                            backgroundColor: el.style.background_color,
                            borderRadius: el.style.border_radius,
                            zIndex: el.z_index,
                            overflow: "hidden",
                          }}
                        >
                          <StudioElementRenderer
                            element={el}
                            theme={doc.theme}
                            scale={0.19}
                            thumbnail
                          />
                        </div>
                      ))}
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-1 text-[11px]">
                    <span className="truncate font-medium text-slate-200">
                      {idx + 1}. {pg.title}
                    </span>
                  </div>

                  <div className="mt-1.5 flex items-center justify-end gap-0.5 opacity-80">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMovePage(idx, -1);
                      }}
                      className="rounded p-0.5 hover:bg-slate-700 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === doc.pages.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMovePage(idx, 1);
                      }}
                      className="rounded p-0.5 hover:bg-slate-700 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicatePage(pg.id);
                      }}
                      className="rounded p-0.5 hover:bg-slate-700"
                      title="Duplicate page"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={doc.pages.length <= 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePage(pg.id);
                      }}
                      className="rounded p-0.5 text-slate-400 hover:text-rose-400 disabled:opacity-30"
                      title="Delete page"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* CENTER: INTERACTIVE A4 DESIGN CANVAS */}
        <main className="flex min-w-0 flex-1 flex-col bg-slate-950">
          {/* Canvas sub-toolbar */}
          <div className="flex h-10 shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/40 px-4 text-xs">
            <div className="flex items-center gap-2">
              {activePage && (
                <input
                  value={activePage.title}
                  onChange={(e) => {
                    const nextDoc = structuredClone(doc);
                    const pg = nextDoc.pages.find((p) => p.id === activePage.id);
                    if (pg) pg.title = e.target.value;
                    commitLocalDoc(nextDoc);
                  }}
                  className="rounded bg-transparent px-2 py-0.5 font-medium text-slate-200 hover:bg-slate-800 focus:bg-slate-800 focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={handleSavePageAsTemplate}
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-400 hover:bg-slate-800 hover:text-white"
                title="Save this page as a reusable template"
              >
                <BookmarkPlus className="h-3 w-3" /> Save Template
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSnapGrid((v) => !v)}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 ${
                  snapGrid ? "bg-cyan-500/20 text-cyan-300" : "text-slate-400 hover:bg-slate-800"
                }`}
              >
                <Grid3X3 className="h-3 w-3" /> Snap
              </button>
              <button
                type="button"
                onClick={() => setShowGuides((v) => !v)}
                className={`rounded px-2 py-0.5 ${
                  showGuides ? "bg-cyan-500/20 text-cyan-300" : "text-slate-400 hover:bg-slate-800"
                }`}
              >
                Guides
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => clamp(z - 0.1, 0.4, 1.5))}
                className="rounded p-1 text-slate-300 hover:bg-slate-800"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center font-mono text-[11px]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => clamp(z + 0.1, 0.4, 1.5))}
                className="rounded p-1 text-slate-300 hover:bg-slate-800"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable canvas stage */}
          <div
            className="flex flex-1 items-start justify-center overflow-auto p-8"
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onClick={() => {
              setSelectedElIds([]);
              setEditingElId(null);
            }}
          >
            {activePage && (
              <div
                ref={canvasRef}
                className="relative shrink-0 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
                style={{
                  width: BASE_W * zoom,
                  height: BASE_H * zoom,
                  backgroundColor: activePage.background.color,
                  backgroundImage:
                    showGuides && !previewMode
                      ? "radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)"
                      : undefined,
                  backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
                }}
              >
                {/* Print-safe margin guide */}
                {showGuides && !previewMode && (
                  <div
                    className="pointer-events-none absolute border border-dashed border-cyan-400/25"
                    style={{ inset: "4%" }}
                  />
                )}

                {activePage.elements
                  .slice()
                  .sort((a, b) => a.z_index - b.z_index)
                  .map((el) => {
                    const isSelected = selectedElIds.includes(el.id);
                    const hasIssue = pageIssues.some((i) => i.element_id === el.id);
                    const isEditing = editingElId === el.id;

                    return (
                      <div
                        key={el.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (previewMode) return;
                          if (e.shiftKey) {
                            setSelectedElIds((prev) =>
                              prev.includes(el.id)
                                ? prev.filter((x) => x !== el.id)
                                : [...prev, el.id]
                            );
                          } else {
                            setSelectedElIds([el.id]);
                            setRightTab("properties");
                          }
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (!previewMode && (el.type === "heading" || el.type === "text")) {
                            setEditingElId(el.id);
                          }
                        }}
                        onPointerDown={(e) => {
                          if (previewMode || el.locked || isEditing) return;
                          e.stopPropagation();
                          dragRef.current = {
                            mode: "move",
                            elId: el.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: el.position.x,
                            origY: el.position.y,
                            origW: el.size.width,
                            origH: el.size.height,
                          };
                        }}
                        style={{
                          position: "absolute",
                          left: `${el.position.x * 100}%`,
                          top: `${el.position.y * 100}%`,
                          width: `${el.size.width * 100}%`,
                          height: `${el.size.height * 100}%`,
                          zIndex: el.z_index,
                          opacity: el.style.opacity,
                          transform: `rotate(${el.rotation}deg)`,
                          backgroundColor: el.style.background_color,
                          border:
                            el.style.border_width > 0
                              ? `${el.style.border_width}px solid ${el.style.border_color}`
                              : undefined,
                          borderRadius: el.style.border_radius,
                          padding: el.style.padding * zoom,
                          cursor: previewMode ? "default" : el.locked ? "not-allowed" : "move",
                          boxShadow:
                            !previewMode && isSelected
                              ? "0 0 0 2px #22d3ee"
                              : !previewMode && hasIssue
                                ? "0 0 0 2px #f59e0b"
                                : undefined,
                        }}
                      >
                        {isEditing ? (
                          <textarea
                            autoFocus
                            value={el.content}
                            onChange={(e) => updateSelectedEl({ content: e.target.value })}
                            onBlur={() => setEditingElId(null)}
                            className="h-full w-full resize-none bg-black/40 p-1 text-white focus:outline-none"
                            style={{ fontSize: `${el.style.font_size * zoom}pt` }}
                          />
                        ) : (
                          <StudioElementRenderer
                            element={el}
                            theme={doc.theme}
                            scale={zoom * 0.78}
                          />
                        )}

                        {/* Corner Resize Handle */}
                        {!previewMode && isSelected && !el.locked && (
                          <div
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              dragRef.current = {
                                mode: "resize",
                                elId: el.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: el.position.x,
                                origY: el.position.y,
                                origW: el.size.width,
                                origH: el.size.height,
                              };
                            }}
                            className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-se-resize rounded-sm border border-slate-900 bg-cyan-400"
                          />
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </main>

        {/* RIGHT SIDEBAR: PROPERTIES / INSERT / AI ASSISTANT */}
        <aside className="flex w-72 shrink-0 flex-col border-l border-slate-800 bg-slate-900/70">
          <div className="grid grid-cols-3 border-b border-slate-800 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setRightTab("properties")}
              className={`py-2.5 ${
                rightTab === "properties"
                  ? "border-b-2 border-cyan-400 text-cyan-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Properties
            </button>
            <button
              type="button"
              onClick={() => setRightTab("insert")}
              className={`py-2.5 ${
                rightTab === "insert"
                  ? "border-b-2 border-cyan-400 text-cyan-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              Insert
            </button>
            <button
              type="button"
              onClick={() => setRightTab("ai")}
              className={`py-2.5 ${
                rightTab === "ai"
                  ? "border-b-2 border-cyan-400 text-cyan-300"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              AI Bot
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 text-xs">
            {/* PROPERTIES TAB */}
            {rightTab === "properties" && (
              <>
                {!selectedEl ? (
                  <div className="space-y-4">
                    <div className="text-slate-400">
                      Click any element on the canvas to edit its properties, or customize page
                      background below:
                    </div>
                    {activePage && (
                      <div>
                        <label className="mb-1 block font-semibold text-slate-300">
                          Page Background Color
                        </label>
                        <input
                          type="color"
                          value={activePage.background.color}
                          onChange={(e) => {
                            const nextDoc = structuredClone(doc);
                            const pg = nextDoc.pages.find((p) => p.id === activePage.id);
                            if (pg) {
                              pg.background = { type: "solid", color: e.target.value };
                            }
                            commitLocalDoc(nextDoc);
                          }}
                          className="h-9 w-full cursor-pointer rounded border border-slate-700 bg-slate-800"
                        />
                      </div>
                    )}
                    {validation && pageIssues.length > 0 && (
                      <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
                        <div className="font-bold text-amber-300">
                          Page Layout Issues ({pageIssues.length})
                        </div>
                        {pageIssues.map((iss, i) => (
                          <div key={i} className="text-[11px] text-amber-100">
                            • {iss.message}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold uppercase tracking-wider text-cyan-300">
                        {selectedEl.type.replace(/_/g, " ")}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => updateSelectedEl({ locked: !selectedEl.locked })}
                          className="rounded p-1 hover:bg-slate-800"
                          title="Lock / Unlock"
                        >
                          {selectedEl.locked ? (
                            <Lock className="h-3.5 w-3.5 text-amber-400" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5 text-slate-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteSelected}
                          className="rounded p-1 text-rose-400 hover:bg-rose-500/20"
                          title="Delete element"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Content */}
                    {selectedEl.type !== "shape" && selectedEl.type !== "divider" && (
                      <div>
                        <label className="mb-1 block text-slate-400">
                          {selectedEl.type === "image" ? "Image URL" : "Content / Title"}
                        </label>
                        <textarea
                          rows={selectedEl.type === "image" ? 2 : 3}
                          value={selectedEl.content}
                          onChange={(e) => updateSelectedEl({ content: e.target.value })}
                          className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    )}

                    {/* Typography */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-slate-400">Font Size</label>
                        <input
                          type="number"
                          value={selectedEl.style.font_size}
                          onChange={(e) =>
                            updateSelectedStyle({ font_size: Number(e.target.value) })
                          }
                          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-400">Weight</label>
                        <select
                          value={selectedEl.style.font_weight}
                          onChange={(e) =>
                            updateSelectedStyle({ font_weight: Number(e.target.value) })
                          }
                          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-white"
                        >
                          <option value={400}>Normal</option>
                          <option value={600}>Semibold</option>
                          <option value={700}>Bold</option>
                          <option value={800}>ExtraBold</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-slate-400">Text Color</label>
                        <input
                          type="color"
                          value={
                            selectedEl.style.color.startsWith("#")
                              ? selectedEl.style.color
                              : "#FFFFFF"
                          }
                          onChange={(e) => updateSelectedStyle({ color: e.target.value })}
                          className="h-8 w-full cursor-pointer rounded border border-slate-700 bg-slate-800"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-400">Fill Color</label>
                        <input
                          type="color"
                          value={
                            selectedEl.style.background_color.startsWith("#")
                              ? selectedEl.style.background_color
                              : "#1C2228"
                          }
                          onChange={(e) =>
                            updateSelectedStyle({ background_color: e.target.value })
                          }
                          className="h-8 w-full cursor-pointer rounded border border-slate-700 bg-slate-800"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-slate-400">Align</label>
                        <select
                          value={selectedEl.style.text_align}
                          onChange={(e) => updateSelectedStyle({ text_align: e.target.value })}
                          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-white"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                          <option value="justify">Justify</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-400">Radius</label>
                        <input
                          type="number"
                          value={selectedEl.style.border_radius}
                          onChange={(e) =>
                            updateSelectedStyle({ border_radius: Number(e.target.value) })
                          }
                          className="w-full rounded border border-slate-700 bg-slate-800 px-2 py-1 text-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block text-slate-400">Opacity</label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={selectedEl.style.opacity}
                          onChange={(e) =>
                            updateSelectedStyle({ opacity: Number(e.target.value) })
                          }
                          className="w-full"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-400">Layer (Z)</label>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateSelectedEl({ z_index: Math.max(0, selectedEl.z_index - 1) })
                            }
                            className="flex-1 rounded border border-slate-700 bg-slate-800 py-1 hover:bg-slate-700"
                          >
                            Back
                          </button>
                          <button
                            type="button"
                            onClick={() => updateSelectedEl({ z_index: selectedEl.z_index + 1 })}
                            className="flex-1 rounded border border-slate-700 bg-slate-800 py-1 hover:bg-slate-700"
                          >
                            Front
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* INSERT TAB */}
            {rightTab === "insert" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { type: "heading" as const, label: "Heading", icon: Heading },
                    { type: "text" as const, label: "Text Block", icon: Type },
                    { type: "shape" as const, label: "Shape", icon: Square },
                    { type: "divider" as const, label: "Divider", icon: Minus },
                    { type: "statistics_card" as const, label: "KPI Card", icon: Layers },
                    { type: "bar_chart" as const, label: "Bar Chart", icon: BarChart3 },
                    { type: "pie_chart" as const, label: "Pie Chart", icon: PieIcon },
                    { type: "donut_chart" as const, label: "Donut Chart", icon: Shapes },
                    { type: "toc" as const, label: "Auto TOC", icon: LayoutTemplate },
                    { type: "page_number" as const, label: "Page #", icon: Plus },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => handleAddElement(item.type)}
                        className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-left text-slate-200 hover:border-cyan-400 hover:text-white"
                      >
                        <Icon className="h-3.5 w-3.5 text-cyan-300" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-slate-800 pt-3">
                  <div className="mb-2 font-bold text-slate-300">Media Library</div>
                  <label className="mb-3 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-cyan-500/50 bg-cyan-500/10 py-2 text-cyan-300 hover:bg-cyan-500/20">
                    <ImagePlus className="h-4 w-4" />
                    {uploadingMedia ? "Uploading..." : "Upload Image"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleMediaUpload}
                      className="hidden"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddElement("image", "/assets/uiet-logo.png")}
                      className="overflow-hidden rounded-lg border border-slate-700 bg-slate-800 p-1 hover:border-cyan-400"
                    >
                      <img src="/assets/uiet-logo.png" alt="UIET" className="h-14 w-full object-contain" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddElement("image", "/assets/pu-seal.png")}
                      className="overflow-hidden rounded-lg border border-slate-700 bg-white p-1 hover:border-cyan-400"
                    >
                      <img src="/assets/pu-seal.png" alt="PU Seal" className="h-14 w-full object-contain" />
                    </button>
                    {mediaAssets.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleAddElement("image", m.url)}
                        className="overflow-hidden rounded-lg border border-slate-700 bg-slate-800 hover:border-cyan-400"
                      >
                        <img src={m.url} alt={m.caption} className="h-14 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* AI ASSISTANT TAB */}
            {rightTab === "ai" && (
              <div className="flex h-full flex-col justify-between gap-3">
                <div className="space-y-2.5 overflow-y-auto">
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-3 text-[11px] text-cyan-100">
                    <div className="mb-1 flex items-center gap-1.5 font-bold text-cyan-300">
                      <Bot className="h-3.5 w-3.5" /> AI Design Assistant
                    </div>
                    Ask me to modify this page, change colors/theme, add Top-N students, faculty
                    directory, charts, or HOD messages.
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Change heading color to gold",
                      "Add a placement statistics page with charts",
                      "Add top 6 students page",
                      "Apply navy and gold theme",
                    ].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setAiPrompt(s)}
                        className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-[10px] text-slate-300 hover:border-cyan-400 hover:text-white"
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {aiMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`rounded-lg p-2.5 text-[11px] leading-relaxed ${
                        m.role === "user"
                          ? "bg-slate-800 text-white"
                          : "border border-indigo-500/30 bg-indigo-500/15 text-indigo-100"
                      }`}
                    >
                      <span className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider opacity-60">
                        {m.role === "user" ? "You" : "AI Studio"}
                      </span>
                      {m.text}
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAiSend} className="flex gap-1.5 border-t border-slate-800 pt-3">
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask AI to edit or add..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={aiLoading}
                    className="rounded-lg bg-cyan-500 px-2.5 text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                  >
                    {aiLoading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </button>
                </form>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* TEMPLATE LIBRARY MODAL */}
      {showTemplateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Insert Page from Template</h2>
              <button
                type="button"
                onClick={() => setShowTemplateModal(false)}
                className="text-sm text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleAddFromTemplate(tpl)}
                  className="rounded-xl border border-slate-700 bg-slate-800 p-4 text-left transition hover:border-cyan-400"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    {tpl.category}
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">{tpl.name}</div>
                  <p className="mt-1 text-[11px] text-slate-400">{tpl.description}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
