import { ArrowRight, Bot, GraduationCap, ShieldCheck, Users } from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { roleHome } from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";

export function LandingPage() {
  const { user, loading } = useAuth();
  if (!loading && user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-slate-50 to-indigo-50/40">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">CampusFolio</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="btn-secondary">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary">
            Create account
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-24 pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-500/20">
            Verified Academic Portfolios • Powered by RAG
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Showcase student talent. Discover top candidates with AI.
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            A role-based academic platform where administrators verify every student and faculty
            account, students build living portfolios, and faculty find top matches using smart
            filters and a RAG-powered assistant.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link to="/register" className="btn-primary !px-6 !py-3 text-base">
              Register as Student or Faculty
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-secondary !px-6 !py-3 text-base">
              Sign in to Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-6 md:grid-cols-3">
          <div className="card p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Admin Verification Gate</h3>
            <p className="mt-2 text-sm text-slate-600">
              Every student and faculty registration starts in a pending approval state until
              verified and activated by an administrator seeded from the terminal.
            </p>
          </div>
          <div className="card p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">
              Structured Student Portfolios
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Students maintain their CGPA, skills, projects, and achievements with automatic
              semantic indexing for instant faculty discovery.
            </p>
          </div>
          <div className="card p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Bot className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">Faculty RAG AI Bot</h3>
            <p className="mt-2 text-sm text-slate-600">
              Ask natural-language questions like &ldquo;students skilled in FastAPI and PyTorch&rdquo;
              and receive ranked profiles with grounded evidence snippets.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
