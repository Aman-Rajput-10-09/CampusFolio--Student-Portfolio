import { Newspaper, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CAMPUS_ILLUSTRATIONS } from "./CampusGallery";

interface AuthShellProps {
  title: string;
  subtitle: string;
  eyebrow?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: "Admin-verified accounts",
    desc: "Authentic student & faculty profiles approved before sign-in.",
  },
  {
    icon: Sparkles,
    title: "AI Portfolio Assistant",
    desc: "Discover talent by skill, project, or research with verified excerpts.",
  },
  {
    icon: Newspaper,
    title: "Annual Newsletter Studio",
    desc: "Turn verified achievements into dynamic, print-ready editions.",
  },
];

const SHOWCASE_AVATARS = [
  "/assets/portraits/ananya.svg",
  "/assets/portraits/aarav.svg",
  "/assets/portraits/meera.svg",
  "/assets/portraits/kabir.svg",
];

export function AuthShell({
  title,
  subtitle,
  eyebrow = "UIET • Information Technology",
  children,
  maxWidthClass = "max-w-md",
}: AuthShellProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const activeSlide = CAMPUS_ILLUSTRATIONS[slideIdx];

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % CAMPUS_ILLUSTRATIONS.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="grid min-h-screen bg-[#f3f7fa] lg:grid-cols-12">
      {/* Left Brand Showcase Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a1d22] via-[#0f343c] to-[#006b63] p-10 text-white lg:col-span-5 lg:flex xl:p-12">
        {/* Ambient decorative glow */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />

        {/* Brand */}
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3">
            <img src="/campusfolio.svg" className="h-11 w-11" alt="" />
            <div>
              <span className="wordmark block text-xl font-extrabold tracking-tight text-white">
                Campus<span className="text-teal-300">Folio</span>
              </span>
              <span className="block text-[11px] font-medium text-teal-100/80">
                {eyebrow}
              </span>
            </div>
          </Link>
        </div>

        {/* Center Hero Card */}
        <div className="relative z-10 my-8 space-y-6">
          <div className="space-y-3">
            <h2 className="font-uiet text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-[34px]">
              Showcase real work.
              <br />
              <span className="text-teal-300">Celebrate every milestone.</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-teal-50/80">
              One verified campus workspace for student portfolios, peer discovery, live notices, faculty talent search, and annual newsletters.
            </p>
          </div>

          {/* Illustrated Campus Preview Carousel */}
          <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-1.5 shadow-2xl backdrop-blur">
            <img
              key={activeSlide.id}
              src={activeSlide.image}
              alt={activeSlide.title}
              className="anim-scale-in h-48 w-full rounded-xl object-cover"
            />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 backdrop-blur-md">
              <div className="flex items-center -space-x-2">
                {SHOWCASE_AVATARS.map((src, i) => (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    className="h-7 w-7 rounded-full border-2 border-slate-900 bg-white object-cover"
                    style={{ zIndex: 4 - i }}
                  />
                ))}
              </div>
              <div className="min-w-0 flex-1 text-right">
                <p className="truncate text-[11px] font-semibold text-teal-100">
                  {activeSlide.tag}
                </p>
                <div className="mt-1 flex justify-end gap-1">
                  {CAMPUS_ILLUSTRATIONS.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Show ${item.tag}`}
                      onClick={() => setSlideIdx(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === slideIdx ? "w-5 bg-teal-300" : "w-1.5 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Feature Highlights */}
          <div className="space-y-3 pt-1">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, desc }) => (
              <div key={itemTitle} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-teal-200 ring-1 ring-white/15">
                  <Icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-white">{itemTitle}</p>
                  <p className="text-xs leading-snug text-teal-100/75">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="relative z-10 text-xs text-teal-100/60">
          CampusFolio • Institutional Portfolio &amp; Publishing Suite
        </p>
      </aside>

      {/* Right Form Panel */}
      <main className="relative flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-teal-200/30 blur-3xl" />

        <div className={`anim-fade-up relative z-10 w-full ${maxWidthClass}`}>
          {/* Mobile Brand Header */}
          <div className="mb-6 flex items-center justify-center lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img src="/campusfolio.svg" className="h-10 w-10" alt="" />
              <span className="wordmark text-xl font-extrabold text-slate-900">
                Campus<span className="text-brand-600">Folio</span>
              </span>
            </Link>
          </div>

          <div className="mb-6 text-center lg:text-left">
            <h1 className="font-uiet text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{subtitle}</p>
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
