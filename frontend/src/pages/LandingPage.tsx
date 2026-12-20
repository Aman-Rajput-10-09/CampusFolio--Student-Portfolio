import {
  ArrowRight,
  Bell,
  Bot,
  GraduationCap,
  Newspaper,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Link, Navigate } from "react-router-dom";
import { HeroBackdrop } from "../components/HeroBackdrop";
import { roleHome } from "../components/ProtectedRoute";
import { useAuth } from "../context/AuthContext";

const SHOWCASE_AVATARS = [
  "/assets/portraits/ananya.svg",
  "/assets/portraits/aarav.svg",
  "/assets/portraits/meera.svg",
  "/assets/portraits/kabir.svg",
  "/assets/portraits/priya.svg",
];

const ROLES = [
  {
    icon: GraduationCap,
    title: "For Students",
    accent: "from-teal-500 to-emerald-500",
    points: [
      "Build a verified portfolio with projects, internships & links",
      "Explore peer portfolios by batch and skill",
      "Share updates live on the Campus Feed & Notice Board",
    ],
  },
  {
    icon: Bot,
    title: "For Faculty",
    accent: "from-indigo-500 to-sky-500",
    points: [
      "Filter active students by batch, skill, and CGPA",
      "Use the AI Portfolio Assistant for ranked, evidence-backed matches",
      "Publish notices with live campus notifications",
    ],
  },
  {
    icon: Newspaper,
    title: "For Administration",
    accent: "from-amber-500 to-orange-500",
    points: [
      "Verify and approve student & faculty registrations",
      "Review submitted stories across 5 structured categories",
      "Design dynamic annual newsletters & export print-ready PDFs",
    ],
  },
];

const CAMPUS_STORIES = [
  {
    image: "/assets/research-print.png",
    tag: "Research & Labs",
    title: "Publications, Theses & Grants",
  },
  {
    image: "/assets/startups-print.png",
    tag: "Innovation",
    title: "Startups, Patents & Open Source",
  },
  {
    image: "/assets/clubs-print.png",
    tag: "Campus Life",
    title: "Clubs, Hackathons & Fests",
  },
];

export function LandingPage() {
  const { user, loading } = useAuth();
  if (!loading && user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-slate-900">
      {/* Sticky Glass Header */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#081a20]/70 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/20 text-teal-200 ring-1 ring-teal-300/30">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="wordmark text-lg font-extrabold tracking-tight text-white">
              Campus<span className="text-teal-300">Folio</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-teal-50/85 md:flex">
            <a href="#roles" className="transition hover:text-white">Roles</a>
            <a href="#highlights" className="transition hover:text-white">Highlights</a>
            <Link to="/team" className="transition hover:text-white">Team</Link>
            <Link to="/login" className="transition hover:text-white">Sign in</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20 sm:text-sm"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-teal-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:bg-teal-300 sm:text-sm"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      {/* Full-Bleed Animated Hero */}
      <section className="relative flex min-h-[88vh] items-center overflow-hidden pt-20 text-white">
        <HeroBackdrop />

        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-300/30 bg-white/10 px-4 py-1.5 text-xs font-semibold text-teal-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-teal-300" />
              Verified Campus Portfolios • Live Feed • Annual Publishing
            </div>

            <h1 className="font-uiet mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Where student talent meets{" "}
              <span className="bg-gradient-to-r from-teal-300 via-emerald-200 to-cyan-200 bg-clip-text text-transparent">
                real discovery.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-teal-50/85 sm:text-lg">
              Build a verified academic portfolio, explore peer work, receive live campus alerts, discover talent with AI search, and publish standout department newsletters.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl shadow-teal-500/25 transition hover:-translate-y-0.5 hover:bg-teal-300 sm:text-base"
              >
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20 sm:text-base"
              >
                Sign in to Dashboard
              </Link>
            </div>

            {/* Social Proof / Live Highlights Strip */}
            <div className="mx-auto mt-12 inline-flex flex-wrap items-center justify-center gap-4 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 backdrop-blur-md">
              <div className="flex items-center -space-x-2">
                {SHOWCASE_AVATARS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    className="h-8 w-8 rounded-full border-2 border-[#0c272e] bg-white object-cover"
                    style={{ zIndex: 5 - i }}
                  />
                ))}
              </div>
              <div className="h-5 w-px bg-white/20 hidden sm:block" />
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium text-teal-50/90">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300" /> Verified accounts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bell className="h-4 w-4 text-amber-300" /> Real-time alerts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-cyan-300" /> Peer directory
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Role Showcase */}
      <section id="roles" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-700">
            One Platform, Three Workspaces
          </span>
          <h2 className="font-uiet mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Designed for the entire campus
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {ROLES.map(({ icon: Icon, title, accent, points }) => (
            <div
              key={title}
              className="card group flex flex-col justify-between p-6 transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-xl"
            >
              <div>
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-md`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-lg font-extrabold text-slate-900">{title}</h3>
                <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
                  {points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Campus Visual Strip */}
      <section id="highlights" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-brand-700">
              Beyond Grades
            </span>
            <h2 className="font-uiet mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Capture every milestone worth sharing
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Rocket className="h-4 w-4 text-brand-600" /> Web + Android Companion
          </span>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {CAMPUS_STORIES.map((story) => (
            <div
              key={story.title}
              className="group relative h-64 overflow-hidden rounded-2xl shadow-md"
            >
              <img
                src={story.image}
                alt={story.title}
                className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white">
                <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-teal-200 backdrop-blur">
                  {story.tag}
                </span>
                <h3 className="mt-2 text-lg font-extrabold">{story.title}</h3>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#091c22] via-[#11373d] to-[#0f5e59] p-8 text-white shadow-xl sm:p-12">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-uiet text-2xl font-extrabold tracking-tight sm:text-3xl">
                Ready to join CampusFolio?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-teal-50/85 sm:text-base">
                Create your account for verification and start showcasing your projects, research, and campus contributions.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-teal-300"
              >
                Create account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span className="font-semibold text-slate-700">CampusFolio</span>
          <span>Student Portfolio, Discovery &amp; Annual Publishing Platform</span>
        </div>
      </footer>
    </div>
  );
}
