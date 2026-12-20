import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { useEffect, useState } from "react";

export interface CampusIllustration {
  id: string;
  image: string;
  tag: string;
  title: string;
  description: string;
  accent: string;
}

export const CAMPUS_ILLUSTRATIONS: CampusIllustration[] = [
  {
    id: "campus",
    image: "/assets/campus-print.png",
    tag: "Campus Life",
    title: "Collaborate, Build & Grow Together",
    description:
      "A verified workspace connecting students, mentors, and department administrators across every batch.",
    accent: "from-teal-500/80 to-emerald-500/80",
  },
  {
    id: "research",
    image: "/assets/research-print.png",
    tag: "Research & Labs",
    title: "Publications, Theses & Grants",
    description:
      "Showcase peer-reviewed papers, laboratory breakthroughs, and faculty-guided research projects.",
    accent: "from-sky-500/80 to-indigo-500/80",
  },
  {
    id: "startups",
    image: "/assets/startups-print.png",
    tag: "Innovation",
    title: "Startups, Patents & Open Source",
    description:
      "Highlight student ventures, hackathons, GSoC contributions, and real-world engineering impact.",
    accent: "from-amber-500/80 to-orange-500/80",
  },
  {
    id: "clubs",
    image: "/assets/clubs-print.png",
    tag: "Student Societies",
    title: "Clubs, Leadership & Fests",
    description:
      "Capture organizing teams, annual tech fests, workshops, and community milestones year-round.",
    accent: "from-rose-500/80 to-pink-500/80",
  },
];

export function CampusGallery() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  const active = CAMPUS_ILLUSTRATIONS[activeIdx];

  useEffect(() => {
    if (paused || lightboxOpen) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % CAMPUS_ILLUSTRATIONS.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [paused, lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") setActiveIdx((p) => (p + 1) % CAMPUS_ILLUSTRATIONS.length);
      if (e.key === "ArrowLeft")
        setActiveIdx((p) => (p - 1 + CAMPUS_ILLUSTRATIONS.length) % CAMPUS_ILLUSTRATIONS.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  return (
    <div
      className="space-y-5"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Featured Interactive Spotlight */}
      <div className="relative overflow-hidden rounded-3xl border border-[#dce7e5] bg-[#0a1d22] shadow-xl">
        <div className="relative h-[300px] sm:h-[380px] lg:h-[430px]">
          <img
            key={active.id}
            src={active.image}
            alt={active.title}
            className="anim-scale-in h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#081a20]/95 via-[#081a20]/35 to-transparent" />

          {/* Top controls */}
          <div className="absolute left-5 right-5 top-5 flex items-center justify-between gap-3">
            <span
              className={`inline-flex items-center rounded-full bg-gradient-to-r ${active.accent} px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-md backdrop-blur`}
            >
              {active.tag}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="Expand illustration"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-slate-950/80"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Expand</span>
            </button>
          </div>

          {/* Bottom caption + prev/next */}
          <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
            <div key={`cap-${active.id}`} className="anim-fade-up max-w-2xl text-white">
              <h3 className="font-uiet text-xl font-extrabold tracking-tight sm:text-2xl lg:text-3xl">
                {active.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-teal-50/85 sm:text-sm">
                {active.description}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous illustration"
                onClick={() =>
                  setActiveIdx((p) => (p - 1 + CAMPUS_ILLUSTRATIONS.length) % CAMPUS_ILLUSTRATIONS.length)
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur transition hover:bg-white/25"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next illustration"
                onClick={() => setActiveIdx((p) => (p + 1) % CAMPUS_ILLUSTRATIONS.length)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur transition hover:bg-white/25"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 4-Card Illustration Selector */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {CAMPUS_ILLUSTRATIONS.map((item, idx) => {
          const isActive = idx === activeIdx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-pressed={isActive}
              className={`group relative overflow-hidden rounded-2xl border text-left transition duration-200 ${
                isActive
                  ? "border-brand-600 ring-2 ring-brand-500/30 shadow-lg"
                  : "border-[#dfe7e5] bg-white opacity-85 hover:opacity-100 hover:border-brand-300 hover:shadow-md"
              }`}
            >
              <div className="relative h-28 overflow-hidden sm:h-32">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
                <span className="absolute bottom-2.5 left-3 right-3 text-xs font-bold text-white">
                  {item.tag}
                </span>
              </div>
              <div className="bg-white px-3 py-2.5">
                <p className="truncate text-xs font-semibold text-slate-800">{item.title}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Accessible Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-scale-in relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-[#0a1d22] shadow-2xl"
          >
            <img
              src={active.image}
              alt={active.title}
              className="max-h-[75vh] w-full object-contain bg-[#061216]"
            />
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close preview"
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/75 text-white transition hover:bg-slate-900"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                  {active.tag}
                </p>
                <p className="text-base font-extrabold">{active.title}</p>
              </div>
              <span className="text-xs text-teal-100/75">
                {activeIdx + 1} / {CAMPUS_ILLUSTRATIONS.length} · Use ← → keys or Esc
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
