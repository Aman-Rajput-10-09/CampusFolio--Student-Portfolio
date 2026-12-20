import {
  Bot,
  Code2,
  ExternalLink,
  Github,
  GraduationCap,
  Heart,
  Linkedin,
  Megaphone,
  Newspaper,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Avatar } from "../components/Avatar";
import { Layout } from "../components/Layout";
import { useAuth } from "../context/AuthContext";

interface TeamMember {
  name: string;
  rollNumber: string;
  department: string;
  year: string;
  role: string;
  headline: string;
  avatarUrl: string;
  skills: string[];
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    name: "Aman Anand",
    rollNumber: "UE238009",
    department: "Information Technology",
    year: "Batch 2023-27",
    role: "Backend, GenAI & Full-Stack Engineer",
    headline: "",
    avatarUrl: "/uploads/cba270d450264d34b99d194876b201fc.jpg",
    skills: [],
    linkedinUrl: "https://www.linkedin.com/in/aman-anand-65221b2a0/",
  },
  {
    name: "Ankit Kumar",
    rollNumber: "UE238015",
    department: "Information Technology",
    year: "Batch 2023-27",
    role: "Backend & AI Engineer",
    headline: "",
    avatarUrl: "/assets/team/ue238015.jpg",
    skills: [],
    linkedinUrl: "https://www.linkedin.com/in/ankit-kumar-rajera/",
  },
  {
    name: "Anurag",
    rollNumber: "UE238016",
    department: "Information Technology",
    year: "Batch 2023-27",
    role: "Full-Stack & AI Integration Engineer",
    headline: "",
    avatarUrl: "/assets/team/ue238016.jpg",
    skills: [],
    linkedinUrl: "https://www.linkedin.com/in/anurag-a0342827b/",
  },
  {
    name: "Bhavesh Singh",
    rollNumber: "UE238028",
    department: "Information Technology",
    year: "Batch 2023-27",
    role: "Team Leader, Architecture Designer & Backend Platform Engineer",
    headline: "",
    avatarUrl: "/assets/team/ue238028.jpg",
    skills: [],
    linkedinUrl: "https://www.linkedin.com/in/bhaveshsre/",
  },
  {
    name: "Prince Kumar",
    rollNumber: "UE238072",
    department: "Information Technology",
    year: "Batch 2023-27",
    role: "Database Engineer & Data Architect",
    headline: "",
    avatarUrl: "/assets/team/ue238073.jpg",
    skills: [],
    linkedinUrl: "https://www.linkedin.com/in/prince-kumar-273b7441a/",
  },
  {
    name: "Prince Kumar",
    rollNumber: "UE238073",
    department: "Information Technology",
    year: "Batch 2023-27",
    role: "Full-Stack & Cloud Deployment Engineer",
    headline: "",
    avatarUrl: "/assets/team/ue238072.jpg",
    skills: [],
    linkedinUrl: "https://www.linkedin.com/in/prince-kumar-430862290/",
  },
];

const IMPACT_AREAS = [
  {
    icon: ShieldCheck,
    title: "Verified Portfolios & Peers",
    desc: "Admin-approved accounts, rich student portfolios, and a privacy-safe peer explorer.",
  },
  {
    icon: Bot,
    title: "AI Portfolio Assistant",
    desc: "Hybrid RAG search that helps faculty discover students with ranked match excerpts.",
  },
  {
    icon: Megaphone,
    title: "Live Feed, Notices & Alerts",
    desc: "Real-time campus sharing, auto-expiring notices, and live SSE notifications.",
  },
  {
    icon: Newspaper,
    title: "Annual Newsletter Studio",
    desc: "Dynamic A4 visual editor, date-scoped data pulls, templates, and print-ready PDF export.",
  },
];

export function TeamPage() {
  const { user } = useAuth();
  const content = (
    <>
      {/* Hero Banner */}
      <section className="mb-6 flex overflow-hidden rounded-2xl bg-gradient-to-r from-[#0c1a20] via-[#123438] to-[#0f5e59] text-white shadow-sm">
        <div className="flex-1 p-6 sm:p-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-100 ring-1 ring-white/15">
            <Heart className="h-3.5 w-3.5 text-rose-300" />
            Built for our College
          </div>
          <h1 className="font-uiet mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            Meet the Team Behind CampusFolio
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-teal-50/85">
            Designed and engineered to empower students to showcase real work, help faculty discover talent effortlessly, and turn our department&apos;s annual milestones into a publication we can all be proud of.
          </p>
        </div>
        <img
          alt=""
          src="/assets/campus-print.png"
          className="hidden w-1/3 max-w-sm object-cover opacity-90 md:block"
        />
      </section>

      {/* Team Grid */}
      <section className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <Code2 className="h-5 w-5 text-brand-700" />
          <h2 className="text-lg font-bold text-slate-900">Development Team</h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {TEAM_MEMBERS.map((member) => (
            <article
              key={member.rollNumber}
              className="card flex flex-col justify-between overflow-hidden border-brand-200/80 transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-md"
            >
              <div className="h-2 bg-gradient-to-r from-brand-700 via-teal-500 to-emerald-400" />
              <div className="p-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-white p-0.5 shadow-sm ring-2 ring-brand-200">
                    <Avatar name={member.name} src={member.avatarUrl} size={76} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-700 ring-1 ring-brand-200/80">
                      <Sparkles className="h-3 w-3" />
                      {member.role}
                    </span>
                    <h3 className="mt-1.5 text-lg font-extrabold text-slate-900">
                      {member.name}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600">
                      Roll No: <span className="text-brand-700">{member.rollNumber}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {member.department} • {member.year}
                    </p>
                  </div>
                </div>

                {member.headline && (
                  <p className="mt-4 text-xs leading-relaxed text-slate-700">
                    {member.headline}
                  </p>
                )}

                {member.skills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {member.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {(member.githubUrl || member.linkedinUrl || member.portfolioUrl) && (
                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
                {member.githubUrl && (
                  <a
                    href={member.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
                  >
                    <Github className="h-3.5 w-3.5" />
                    GitHub
                  </a>
                )}
                {member.linkedinUrl && (
                  <a
                    href={member.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    LinkedIn
                  </a>
                )}
                {member.portfolioUrl && (
                  <a
                    href={member.portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Portfolio
                  </a>
                )}
                </div>
              )}
            </article>
          ))}

          {/* Future Contributors Slot */}
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-white/70 p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
              <UserPlus className="h-6 w-6" />
            </span>
            <h3 className="mt-3 text-sm font-bold text-slate-800">
              Open for Contributors
            </h3>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              Future student developers, designers, and editorial volunteers who help improve CampusFolio will be credited here.
            </p>
          </div>
        </div>
      </section>

      {/* What We Built */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
          What powers CampusFolio
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {IMPACT_AREAS.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon className="h-4 w-4" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );

  if (user) {
    return <Layout>{content}</Layout>;
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="wordmark text-lg font-extrabold tracking-tight text-slate-900">
              Campus<span className="text-brand-700">Folio</span>
            </span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Link
              to="/login"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-800 sm:text-sm"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {content}
      </main>
    </div>
  );
}
