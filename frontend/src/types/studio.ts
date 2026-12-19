export type StudioElementType =
  | "heading"
  | "text"
  | "image"
  | "shape"
  | "divider"
  | "icon"
  | "student_profile_card"
  | "faculty_profile_card"
  | "achievement_card"
  | "research_publication_card"
  | "project_showcase"
  | "image_gallery"
  | "data_table"
  | "bar_chart"
  | "pie_chart"
  | "donut_chart"
  | "line_chart"
  | "statistics_card"
  | "timeline"
  | "qr_code"
  | "page_number"
  | "header"
  | "footer"
  | "toc";

export interface StudioPosition {
  x: number;
  y: number;
}

export interface StudioSize {
  width: number;
  height: number;
}

export interface StudioElementStyle {
  font_family: string;
  font_size: number;
  font_weight: number;
  font_style: "normal" | "italic";
  text_align: "left" | "center" | "right" | "justify";
  color: string;
  background_color: string;
  border_width: number;
  border_color: string;
  border_radius: number;
  opacity: number;
  padding: number;
  line_height: number;
  letter_spacing: number;
  object_fit: "cover" | "contain" | "fill";
}

export interface StudioElement {
  id: string;
  type: StudioElementType;
  position: StudioPosition;
  size: StudioSize;
  rotation: number;
  z_index: number;
  locked: boolean;
  content: string;
  meta: Record<string, any>;
  style: StudioElementStyle;
  data_binding?: {
    source: string;
    entity_id?: string | null;
    fields: string[];
  } | null;
}

export interface StudioPageBackground {
  type: "solid" | "gradient" | "image";
  color: string;
  gradient?: string | null;
  image_url?: string | null;
}

export interface StudioPage {
  id: string;
  title: string;
  template_key?: string | null;
  width_mm: number;
  height_mm: number;
  orientation: "portrait" | "landscape";
  background: StudioPageBackground;
  elements: StudioElement[];
  show_in_toc: boolean;
  page_number: number;
}

export interface StudioTheme {
  name: string;
  key: string;
  primary_color: string;
  secondary_color: string;
  background_color: string;
  surface_color: string;
  text_color: string;
  muted_text_color: string;
  heading_font: string;
  body_font: string;
}

export interface StudioDocument {
  schema_version: number;
  title: string;
  subtitle: string;
  academic_year: string;
  department: string;
  theme: StudioTheme;
  pages: StudioPage[];
}

export interface StudioEditionSummary {
  id: string;
  title: string;
  academic_year: string;
  department?: string | null;
  theme: string;
  status: "draft" | "published" | "archived";
  schema_version: number;
  doc_version: number;
  page_count: number;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudioEdition {
  id: string;
  title: string;
  subtitle: string;
  academic_year: string;
  department?: string | null;
  theme: string;
  status: "draft" | "published" | "archived";
  schema_version: number;
  doc_version: number;
  document: StudioDocument;
  published_snapshot?: Record<string, any> | null;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudioTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  page_data: StudioPage;
  is_system: boolean;
}

export interface StudioValidationIssue {
  page_id: string;
  page_title: string;
  element_id?: string | null;
  severity: "warning" | "error";
  code: string;
  message: string;
  suggestion: string;
}

export interface StudioValidationResult {
  is_valid: boolean;
  issue_count: number;
  issues: StudioValidationIssue[];
}

export interface StudioRevision {
  id: string;
  newsletter_id: string;
  version: number;
  summary: string;
  created_at: string;
}

export interface StudioExportJob {
  id: string;
  newsletter_id: string;
  status: "queued" | "running" | "completed" | "failed";
  progress: number;
  pdf_url?: string | null;
  error_message?: string | null;
  page_count: number;
  created_at: string;
  completed_at?: string | null;
}
