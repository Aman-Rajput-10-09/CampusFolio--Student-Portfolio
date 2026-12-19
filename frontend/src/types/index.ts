export type UserRole = "admin" | "faculty" | "student";
export type AccountStatus = "pending_approval" | "active" | "rejected" | "suspended";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: AccountStatus;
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
  id: string;
  title: string;
  description: string;
  tech_stack: string[];
  repo_url?: string | null;
  live_url?: string | null;
  created_at: string;
}

export interface Achievement {
  id: string;
  title: string;
  category: string;
  issuer: string;
  description: string;
  achieved_on?: string | null;
  created_at: string;
}

export interface StudentPortfolio {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  department: string;
  year_of_study: number;
  cgpa?: number | null;
  headline: string;
  bio: string;
  skills: string[];
  github_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  resume_summary: string;
  updated_at: string;
  projects: Project[];
  achievements: Achievement[];
}

export interface StudentSummary {
  student_id: string;
  profile_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  department: string;
  year_of_study: number;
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
