export interface AvatarPreset {
  id: string;
  label: string;
  url: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: "dev", label: "Dev", url: "/assets/portraits/dev.svg" },
  { id: "maya", label: "Maya", url: "/assets/portraits/maya.svg" },
  { id: "tara", label: "Tara", url: "/assets/portraits/tara.svg" },
  { id: "zain", label: "Zain", url: "/assets/portraits/zain.svg" },
  { id: "aarav", label: "Aarav", url: "/assets/portraits/aarav.svg" },
  { id: "ananya", label: "Ananya", url: "/assets/portraits/ananya.svg" },
  { id: "kabir", label: "Kabir", url: "/assets/portraits/kabir.svg" },
  { id: "meera", label: "Meera", url: "/assets/portraits/meera.svg" },
  { id: "rohan", label: "Rohan", url: "/assets/portraits/rohan.svg" },
  { id: "priya", label: "Priya", url: "/assets/portraits/priya.svg" },
  { id: "vikram", label: "Vikram", url: "/assets/portraits/vikram.svg" },
  { id: "isha", label: "Isha", url: "/assets/portraits/isha.svg" },
];

export function getFallbackAvatar(seed: string): string {
  const clean = (seed || "CampusFolio").trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PRESETS[hash % AVATAR_PRESETS.length].url;
}

export function isUploadedPhoto(url?: string | null): boolean {
  if (!url) return false;
  return url.startsWith("/uploads/") || url.startsWith("blob:") || (
    (url.startsWith("http://") || url.startsWith("https://")) && !url.includes("/assets/portraits/")
  );
}

export function getRandomAvatar(currentUrl?: string | null): string {
  const candidates = AVATAR_PRESETS.filter((p) => p.url !== currentUrl);
  const pool = candidates.length > 0 ? candidates : AVATAR_PRESETS;
  return pool[Math.floor(Math.random() * pool.length)].url;
}
