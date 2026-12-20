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
import { ChartDataEditor } from "../components/studio/ChartDataEditor";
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
  const [templateQuery, setTemplateQuery] = useState("");
  const [templates, setTemplates] = useState<StudioTemplate[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  const [activePageId, setActivePageId] = useState<string>("");
  const [selectedElIds, setSelectedElIds] = useState<string[]>([]);
  const [editingElId, setEditingElId] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"properties" | "insert" | "ai">("properties");

  const [zoom, setZoom] = useState(0.85);
  const [snapGrid, setSnapGrid] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [mobilePane, setMobilePane] = useState("Canvas");
  const [guideOpen, setGuideOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [showChecks, setShowChecks] = useState(false);
  const [actionError, setActionError] = useState("");
  const [previewMode, setPreviewMode] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [rightWidth, setRightWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem("studio_right_width"));
      return Number.isFinite(saved) && saved >= 240 && saved <= 640 ? saved : 300;
    } catch {
      return 300;
    }
  });
  const [resizingRight, setResizingRight] = useState(false);

  const [leftWidth, setLeftWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem("studio_left_width"));
      return Number.isFinite(saved) && saved >= 160 && saved <= 440 ? saved : 224;
    } catch {
      return 224;
    }
  });
  const [resizingLeft, setResizingLeft] = useState(false);

  const startLeftResize = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = leftWidth;
      setResizingLeft(true);
      const onMove = (ev: PointerEvent) => {
        const next = clamp(startW + (ev.clientX - startX), 160, 440);
        setLeftWidth(next);
      };
      const onUp = (ev: PointerEvent) => {
        const finalW = clamp(startW + (ev.clientX - startX), 160, 440);
        setLeftWidth(finalW);
        setResizingLeft(false);
        try {
          localStorage.setItem("studio_left_width", String(Math.round(finalW)));
        } catch {
          // ignore storage quota errors
        }
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [leftWidth],
  );

  const startRightResize = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      const startX = e.clientX;
      const startW = rightWidth;
      setResizingRight(true);
      const onMove = (ev: PointerEvent) => {
        const next = clamp(startW + (startX - ev.clientX), 240, 640);
        setRightWidth(next);
      };
      const onUp = (ev: PointerEvent) => {
        const finalW = clamp(startW + (startX - ev.clientX), 240, 640);
        setRightWidth(finalW);
        setResizingRight(false);
        try {
          localStorage.setItem("studio_right_width", String(Math.round(finalW)));
        } catch {
          // ignore storage quota errors
        }
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [rightWidth],
  );

  const [historyPast, setHistoryPast] = useState<StudioDocument[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioDocument[]>([]);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [validation, setValidation] = useState<StudioValidationResult | null>(null);
  const [exportError, setExportError] = useState("");
  const [exportJob, setExportJob] = useState<StudioExportJob | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // AI Assistant state
  const [proposal, setProposal] = useState<{
    version: number; operations: { op: string; page?: StudioPage; page_id?: string }[];
  } | null>(null);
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
      apiRequest<StudioTemplate[]>(`/admin/studio/templates?edition_id=${id}`),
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
    loadAll().catch(() => setActionError("Could not load Studio. Check your connection and reopen the edition."));
  }, [loadAll]);

  const activePage = useMemo<StudioPage | null>(() => {
    if (!doc) return null;
    return doc.pages.find((p) => p.id === activePageId) || doc.pages[0] || null;
  }, [doc, activePageId]);

  useEffect(() => {
    if (!doc || showTemplateModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }
      const idx = doc.pages.findIndex((p) => p.id === (activePage?.id ?? activePageId));
      if (idx === -1) return;
      const nextIdx = e.key === "ArrowDown" ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= doc.pages.length) return;
      e.preventDefault();
      const nextPage = doc.pages[nextIdx];
      setActivePageId(nextPage.id);
      setSelectedElIds([]);
      document.getElementById(`thumbnail-${nextPage.id}`)?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [doc, activePage, activePageId, showTemplateModal]);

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
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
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
        return true;
      } catch {
        setSaveState("error");
        return false;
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
      setValidation(null);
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
    setValidation(null);
    setDoc(prev);
    persistDocument(prev, "Undo change");
  };

  const handleRedo = () => {
    if (historyFuture.length === 0 || !doc) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p, structuredClone(doc)]);
    setValidation(null);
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
      setValidation(null);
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
    setMobilePane("Canvas");
    setActivePageId(newPage.id);
  };

  const handleAddFromTemplate = (tpl: StudioTemplate) => {
    if (!doc) return;
    const pg = structuredClone(tpl.page_data);
    pg.id = crypto.randomUUID();
    pg.elements = pg.elements.map((e) => ({ ...e, id: crypto.randomUUID() }));
    const nextDoc = structuredClone(doc);
    const back = nextDoc.pages.findIndex(page => page.template_key === "back_cover");
    nextDoc.pages.splice(back < 0 ? nextDoc.pages.length : back, 0, pg);
    commitLocalDoc(nextDoc);
    setMobilePane("Canvas");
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
    const tpls = await apiRequest<StudioTemplate[]>(`/admin/studio/templates?edition_id=${id}`);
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
    setValidation(null);
    setDoc(res.document);
  };

  const handleValidate = async () => {
    if (!edition || !doc || checking) return;
    setChecking(true);
    setActionError("");
    try {
      if (!(await persistDocument(doc, "Saved before validate"))) return;
      const res = await apiRequest<StudioValidationResult>(
        `/admin/studio/editions/${edition.id}/validate`
      );
      setValidation(res);
      setShowChecks(true);
      setGuideOpen(false);
    } catch {
      setActionError("Could not check the layout. Try Check layout again.");
    } finally {
      setChecking(false);
    }
  };

  const handlePublish = async () => {
    if (!edition || !window.confirm("Mark this edition as published? This saves a snapshot. Use Export PDF separately to download a copy.")) return;
    setActionError("");
    setPublishing(true);
    try {
      if (doc && !(await persistDocument(doc, "Saved before publish"))) return;
      const res = await apiRequest<StudioEdition>(
        `/admin/studio/editions/${edition.id}/publish`,
        { method: "POST" }
      );
      setEdition(res);
      setValidation(null);
      setDoc(res.document);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Could not publish. Check your connection and try again.");
    } finally {
      setPublishing(false);
    }
  };

  const handleExportPdf = async () => {
    if (!edition) return;
    setExportError("");
    if (doc && !(await persistDocument(doc, "Saved before PDF export"))) {
      setExportError("Export stopped. Save your changes successfully before exporting.");
      return;
    }
    try {
      const job = await apiRequest<StudioExportJob>(
        `/admin/studio/editions/${edition.id}/export-pdf`,
        { method: "POST" }
      );
      setExportJob(job);
    } catch {
      setExportError("Could not start PDF export. Please retry.");
    }
  };

  useEffect(() => {
    if (!exportJob || !["queued", "running"].includes(exportJob.status)) return;
    let cancelled = false;
    let failures = 0;
    let timer: number;
    const poll = async () => {
      try {
        const latest = await apiRequest<StudioExportJob>(`/admin/studio/exports/${exportJob.id}`);
        if (!cancelled) setExportJob(latest);
      } catch {
        if (cancelled) return;
        if (++failures < 4) timer = window.setTimeout(poll, 3000);
        else {
          setExportJob(null);
          setExportError("Lost contact with the PDF exporter. Check your connection and retry.");
        }
      }
    };
    timer = window.setTimeout(poll, 2000);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [exportJob]);

  const handleAiSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!edition || !aiPrompt.trim() || saveState !== "saved" || aiLoading) return;
    setProposal(null);
    const text = aiPrompt.trim();
    setAiPrompt("");
    setAiMessages((prev) => [...prev, { role: "user", text }]);
    setAiLoading(true);
    try {
      const res = await apiRequest<{
        assistant_message: string;
        operations: NonNullable<typeof proposal>["operations"];
        edition: StudioEdition;
        validation: StudioValidationResult;
      }>(`/admin/studio/editions/${edition.id}/ai-assist`, {
        method: "POST",
        body: JSON.stringify({
          prompt: text,
          selected_page_id: activePage?.id || null,
          selected_element_ids: selectedElIds,
          apply: false,
        }),
      });
      if (res.operations.length) {
        setProposal({ version: res.edition.doc_version, operations: res.operations });
      }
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

  const applyProposal = async () => {
    if (!edition || !doc || !proposal || saveState !== "saved" || aiLoading) return;
    setAiLoading(true);
    try {
      const updated = await apiRequest<StudioEdition>(`/admin/studio/editions/${edition.id}/operations`, {
        method: "POST",
        body: JSON.stringify({ operations: proposal.operations, expected_version: proposal.version,
          summary: "Applied design assistant proposal" }),
      });
      setHistoryPast(past => [...past.slice(-24), structuredClone(doc)]);
      setHistoryFuture([]);
      setEdition(updated);
      setDoc(updated.document);
      setValidation(null);
      const first = proposal.operations[0];
      const pageId = first.page?.id || first.page_id;
      if (pageId) setActivePageId(pageId);
      setSelectedElIds([]);
      setAiMessages(prev => [...prev, { role: "ai", text: "Changes saved. Use Undo to restore the previous layout." }]);
    } catch (err) {
      setAiMessages(prev => [...prev, { role: "ai", text: err instanceof ApiError ? err.message : "Could not apply edits." }]);
    } finally {
      setProposal(null);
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
        {actionError ? <div role="alert">{actionError}
          <button className="ml-3 underline" onClick={() => navigate("/admin/newsletters")}>Back to editions</button>
        </div> : "Loading Newsletter Design Studio…"}
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* ═══════════════ TOP TOOLBAR ═══════════════ */}
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 py-2 border-b border-slate-800 bg-slate-900 px-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              if (saveState === "saved" || (saveState !== "saving" && await persistDocument(doc, "Save before leaving"))) navigate("/admin/newsletters");
            }}
            disabled={saveState === "saving"}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            title="Back to Editions"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <input
            aria-label="Edition name"
            title="Names this edition in your library. Edit the cover text on the page itself."
            value={doc.title}
            onChange={(e) => commitLocalDoc({ ...doc, title: e.target.value })}
            className="min-w-0 flex-1 rounded bg-transparent px-2 py-1 text-sm font-bold text-white hover:bg-slate-800 focus:bg-slate-800 focus:outline-none"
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
          <span role="status" className="whitespace-nowrap text-[11px] text-slate-300">
            {saveState === "saving"
              ? "Saving..."
              : saveState === "dirty"
                ? "Unsaved"
                : saveState === "error"
                  ? "Sync error"
                  : `Saved v${edition.doc_version}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" aria-expanded={guideOpen} onClick={() => setGuideOpen(!guideOpen)}
            className="rounded-lg border border-cyan-700 px-2 py-1.5 text-xs font-semibold text-cyan-200">Studio guide</button>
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
            disabled={checking || saveState === "saving"} onClick={handleValidate}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
            {checking ? "Checking…" : "Check layout"}
          </button>

          <button
            type="button"
            onClick={() => { setMobilePane("Canvas"); setPreviewMode((v) => !v); }}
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
            disabled={saveState === "saving" || exportJob?.status === "queued" || exportJob?.status === "running"}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>

          <button
            type="button"
            disabled={publishing || saveState === "saving"}
            onClick={handlePublish}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {publishing ? "..." : "Publish"}
          </button>
        </div>
      </header>

      {guideOpen && <section className="grid max-h-[30dvh] shrink-0 gap-4 overflow-y-auto border-b border-cyan-900 bg-slate-900 p-4 text-xs leading-relaxed text-slate-300 md:grid-cols-3">
        <div><h2 className="font-bold text-cyan-200">1 · Choose a page</h2>
          Pick a thumbnail in Pages. Double-click text to rewrite it. Select an item to change its style in Properties.
          <button className="mt-1 block text-white underline" onClick={() => { setGuideOpen(false); setMobilePane("Canvas"); setShowTemplateModal(true); }}>Add a page from a template</button>
        </div>
        <div><h2 className="font-bold text-cyan-200">2 · Adjust the design</h2>
          Drag items to move them. Snap aligns them to the grid. Guides show the print margins. The AI Bot suggests changes for you to approve.
          <button className="mt-1 block text-white underline" onClick={() => { setGuideOpen(false); setMobilePane("Tools"); setRightTab("ai"); }}>Open design assistant</button>
        </div>
        <div><h2 className="font-bold text-cyan-200">3 · Check and share</h2>
          Wait for Saved, then check the layout and preview each page. Export PDF prepares a download. Publish records a snapshot without sending email.
        </div>
      </section>}
      {saveState === "error" && <p role="alert" className="bg-rose-950 p-2 text-sm">Changes could not be saved. Keep this tab open and retry Save before leaving.</p>}
      {actionError && <p role="alert" className="bg-rose-950 p-2 text-sm">{actionError}</p>}
      {validation && showChecks && <section className="max-h-[25dvh] shrink-0 overflow-auto bg-slate-800 p-3 text-xs">
        <div className="flex justify-between gap-3">
          <strong role="status">{validation.issue_count ? "Select an issue to open its page" : "No layout issues found. Preview the pages to check names, dates and photos."}</strong>
          <button className="underline" onClick={() => setShowChecks(false)}>Hide checks</button>
        </div>
        {validation.issues.map((issue, i) => <button key={i} className="mt-2 block text-left text-amber-100 hover:underline"
          onClick={() => {
            setActivePageId(issue.page_id);
            setSelectedElIds(issue.element_id ? [issue.element_id] : []);
            setPreviewMode(false);
            setRightTab("properties");
            setMobilePane("Canvas");
            document.getElementById("thumbnail-" + issue.page_id)?.scrollIntoView?.({ block: "nearest" });
          }}>
          <b>{issue.page_title}</b> · {issue.message} {issue.suggestion}
        </button>)}
      </section>}
      {exportError && <div role="alert" className="bg-red-950 p-3 text-sm text-red-100">{exportError}</div>}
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

      <nav aria-label="Studio panels" className="grid shrink-0 grid-cols-3 bg-slate-900 text-xs lg:hidden">
        {["Pages", "Canvas", "Tools"].map(name => <button key={name} className="p-2 aria-pressed:bg-cyan-800"
          aria-pressed={mobilePane === name} onClick={() => setMobilePane(name)}>{name}</button>)}
      </nav>
      {/* ═══════════════ 3-PANE STUDIO WORKSPACE ═══════════════ */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT SIDEBAR: PAGE NAVIGATOR */}
        <aside
          className={`${mobilePane === "Pages" ? "flex" : "hidden"} lg:flex relative w-full lg:w-[var(--studio-left-w)] shrink-0 flex-col border-r border-slate-800 bg-slate-900/70`}
          style={{ ["--studio-left-w" as string]: `${leftWidth}px` }}
        >
          {/* Draggable resize handle (right edge) */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize pages sidebar"
            title="Drag left/right to resize pages panel (double-click to reset)"
            onPointerDown={startLeftResize}
            onDoubleClick={() => {
              setLeftWidth(224);
              try {
                localStorage.setItem("studio_left_width", "224");
              } catch {
                // ignore
              }
            }}
            className={`hidden lg:block absolute inset-y-0 -right-1 z-30 w-2 cursor-col-resize transition-colors ${
              resizingLeft ? "bg-cyan-400/70" : "hover:bg-cyan-400/40"
            }`}
          />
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

          <select
            aria-label="Jump to page"
            className="mx-3 mt-2 rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs text-white"
            value={activePage?.id}
            onChange={e => {
              setActivePageId(e.target.value);
              setSelectedElIds([]);
              document.getElementById(`thumbnail-${e.target.value}`)?.scrollIntoView({ block: "nearest" });
            }}
          >
            {doc.pages.map((page, index) => (
              <option value={page.id} key={page.id}>{index + 1} · {page.title}</option>
            ))}
          </select>
          <div className="flex-1 space-y-3 overflow-y-auto p-3">
            {doc.pages.map((pg, idx) => {
              const isActive = activePage?.id === pg.id;
              return (
                <div
                  key={pg.id}
                  id={`thumbnail-${pg.id}`}
                  onClick={() => {
                    setMobilePane("Canvas");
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
                            scale={112 / 794}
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
        <main className={`${mobilePane === "Canvas" ? "flex" : "hidden"} lg:flex min-w-0 flex-1 flex-col bg-slate-950`}>
          {/* Canvas sub-toolbar */}
          <div className="flex h-10 shrink-0 items-center justify-between overflow-x-auto whitespace-nowrap border-b border-slate-800 bg-slate-900/40 px-4 text-xs">
            <div className="flex items-center gap-2">
              {activePage && (
                <input
                  aria-label="Page name in the navigator" value={activePage.title}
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
                aria-label="Zoom out" onClick={() => setZoom((z) => clamp(z - 0.1, 0.4, 1.5))}
                className="rounded p-1 text-slate-300 hover:bg-slate-800"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="w-10 text-center font-mono text-[11px]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in" onClick={() => setZoom((z) => clamp(z + 0.1, 0.4, 1.5))}
                className="rounded p-1 text-slate-300 hover:bg-slate-800"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable canvas stage */}
          <div
            className="flex flex-1 items-start overflow-auto p-3 lg:p-8"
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
                className="relative mx-auto shrink-0 overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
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
                            scale={zoom * 0.75}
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
        <aside
          className={`${mobilePane === "Tools" ? "flex" : "hidden"} lg:flex relative w-full lg:w-[var(--studio-right-w)] shrink-0 flex-col border-l border-slate-800 bg-slate-900/70`}
          style={{ ["--studio-right-w" as string]: `${rightWidth}px` }}
        >
          {/* Draggable resize handle (left edge) */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            title="Drag left/right to resize panel (double-click to reset)"
            onPointerDown={startRightResize}
            onDoubleClick={() => {
              setRightWidth(300);
              try {
                localStorage.setItem("studio_right_width", "300");
              } catch {
                // ignore
              }
            }}
            className={`hidden lg:block absolute inset-y-0 -left-1 z-30 w-2 cursor-col-resize transition-colors ${
              resizingRight ? "bg-cyan-400/70" : "hover:bg-cyan-400/40"
            }`}
          />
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
                      Select an item on the page to edit its appearance. Double-click text to rewrite it.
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

                    {/* Chart & KPI Data Editor */}
                    <ChartDataEditor
                      element={selectedEl}
                      onChangeMeta={(nextMeta) => updateSelectedEl({ meta: nextMeta })}
                    />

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
                    Ask about coverage, move a section or style a specific page. Review each proposal before applying it.
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      "Review coverage and layout",
                      "Add startups, M.Tech and clubs",
                      "Move startups before clubs",
                      "Center headings on this page",
                      "Apply Campus Print theme",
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
                      <span className="whitespace-pre-line">{m.text}</span>
                    </div>
                  ))}
                </div>

                {proposal && (
                  <div className="space-y-2 rounded-lg border border-cyan-600 p-3 text-xs">
                    {edition.doc_version !== proposal.version || saveState !== "saved" ? (
                      <p>The draft changed. Ask again after saving.</p>
                    ) : (
                      <button type="button" disabled={aiLoading} onClick={applyProposal}
                        className="mr-3 rounded bg-cyan-400 px-3 py-2 font-bold text-slate-950">
                        Apply changes ({proposal.operations.length})
                      </button>
                    )}
                    <button type="button" onClick={() => setProposal(null)}>Discard</button>
                  </div>
                )}
                {saveState !== "saved" && <p role="status" className="text-amber-200">Save your changes before asking the assistant.</p>}
                <form onSubmit={handleAiSend} className="flex gap-1.5 border-t border-slate-800 pt-3">
                  <input
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask AI to edit or add..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Send design request" disabled={aiLoading || !aiPrompt.trim() || saveState !== "saved"}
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
            <input type="search" placeholder="Search sections, layouts and fields" value={templateQuery}
              onChange={e => setTemplateQuery(e.target.value)}
              className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-white" />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templates.filter(tpl => [tpl.name, tpl.category, tpl.description].join(" ").toLowerCase()
                .includes(templateQuery.trim().toLowerCase())).map((tpl) => (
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
