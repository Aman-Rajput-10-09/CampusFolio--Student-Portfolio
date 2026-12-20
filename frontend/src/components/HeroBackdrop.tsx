/**
 * Full-bleed looping MP4 hero video backdrop with a high-contrast slate-teal
 * gradient scrim so headline, subtitle, and CTAs stay crisp and readable.
 */
export function HeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#07151a]">
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/assets/campus-print.png"
        className="h-full w-full object-cover"
      >
        <source src="/assets/hero-bg.mp4" type="video/mp4" />
      </video>
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(135deg, rgba(7, 21, 26, 0.88) 0%, rgba(13, 45, 51, 0.78) 52%, rgba(15, 94, 89, 0.74) 100%)",
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07151a]/80 via-transparent to-[#07151a]/45" />
    </div>
  );
}
