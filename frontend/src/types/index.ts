export type UserRole = "admin" | "faculty" | "student";
export type AccountStatus = "pending_approval" | "active" | "rejected" | "suspended";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: AccountStatus;
  avatar_url?: string | null;
  rejection_reason?: string | null;
  verified_at?: string | null;
  created_at: string;
  department?: string | null;
  identifier?: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface AdminStats {
  total_users: number;
  pending_approval: number;
  active: number;
  rejected: number;
  suspended: number;
  students: number;
  faculty: number;
}

export interface Project {
  shared_at?: string | null;
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  repo_url?: string | null;
  live_url?: string | null;
  created_at: string;
}

export interface Achievement {
  shared_at?: string | null;
  id: string;
  title: string;
  category: string;
  issuer: string;
  description: string;
  achieved_on?: string | null;
  image_url?: string | null;
  created_at: string;
}

export interface StudentPortfolio {
  programme?: string | null;
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  department: string;
  year_of_study: number;
  batch?: string | null;
  cgpa?: number | null;
  headline: string;
  bio: string;
  skills: string[];
  github_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  avatar_url?: string | null;
  overall_score?: number;
  resume_summary: string;
  updated_at: string;
  projects: Project[];
  achievements: Achievement[];
}

export interface StudentSummary {
  avatar_url?: string | null;
  student_id: string;
  profile_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  department: string;
  year_of_study: number;
  batch?: string | null;
  cgpa?: number | null;
  headline: string;
  skills: string[];
  project_count: number;
  achievement_count: number;
}

export interface RagSnippet {
  source_type: string;
  content: string;
  score: number;
}

export interface RagStudentMatch extends StudentSummary {
  match_score: number;
  matched_snippets: RagSnippet[];
}

export interface RagQueryResponse {
  query: string;
  answer: string;
  results: RagStudentMatch[];
}

export interface NewsletterStudentOption {
  student_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  department: string;
  year_of_study: number;
  batch?: string | null;
  cgpa?: number | null;
  headline: string;
  skills: string[];
  project_count: number;
  achievement_count: number;
}

export interface NewsletterOptions {
  departments: string[];
  total_active_students: number;
  students: NewsletterStudentOption[];
}

export interface NewsletterSnapshotStudent {
  student_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  department: string;
  year_of_study: number;
  batch?: string | null;
  cgpa?: number | null;
  headline: string;
  bio: string;
  resume_summary: string;
  skills: string[];
  github_url?: string | null;
  linkedin_url?: string | null;
  avatar_url?: string | null;
  overall_score?: number;
  projects: {
    id: string;
    title: string;
    description: string;
    tech_stack: string[];
    repo_url?: string | null;
    live_url?: string | null;
  }[];
  achievements: {
    id: string;
    title: string;
    category: string;
    issuer: string;
    description: string;
    achieved_on?: string | null;
    image_url?: string | null;
  }[];
}

export interface NewsletterDepartmentSection {
  name: string;
  student_count: number;
  project_count: number;
  achievement_count: number;
  students: NewsletterSnapshotStudent[];
}

export interface NewsletterSnapshot {
  stats: {
    student_count: number;
    department_count: number;
    project_count: number;
    achievement_count: number;
    avg_cgpa?: number | null;
    top_skills: string[];
  };
  spotlight?: NewsletterSnapshotStudent | null;
  departments: NewsletterDepartmentSection[];
}

export type NewsletterTheme = "uiet_dark" | "editorial" | "modern" | "classic";

export type NewsletterPageType =
  | "cover"
  | "toc"
  | "about"
  | "chart_stats"
  | "spotlight"
  | "achievement_page"
  | "editorial_message"
  | "event_gallery"
  | "faculty_directory"
  | "student_publication"
  | "doctoral_achievement"
  | "placement_stats"
  | "event_contributions"
  | "back_cover";

export interface NewsletterPage {
  id: string;
  order?: number;
  page_number?: number;
  type: NewsletterPageType;
  title: string;
  data: Record<string, any>;
}

export interface MediaAsset {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  category: string;
  caption: string;
  url: string;
  created_at: string;
}

export interface NewsletterSummary {
  id: string;
  title: string;
  subtitle: string;
  academic_year: string;
  scope: "college" | "department";
  department?: string | null;
  theme: NewsletterTheme;
  student_count: number;
  project_count: number;
  achievement_count: number;
  page_count?: number;
  created_at: string;
}

export interface NewsletterDetail {
  id: string;
  title: string;
  subtitle: string;
  academic_year: string;
  scope: "college" | "department";
  department?: string | null;
  theme: NewsletterTheme;
  editor_note: string;
  selected_student_ids: string[];
  snapshot: NewsletterSnapshot;
  pages: NewsletterPage[];
  created_at: string;
}
