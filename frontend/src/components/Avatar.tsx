import { useState } from "react";
import { getFallbackAvatar } from "../lib/avatars";

export function Avatar({ name, src, size = 48 }: { name: string; src?: string | null; size?: number }) {
  const [failedSrc, setFailedSrc] = useState("");
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  const api = import.meta.env.VITE_API_URL;
  const resolved = src?.startsWith("/uploads/") && api
    ? new URL(src, new URL(api, window.location.origin)).href
    : src;
  const safeCustom = resolved && resolved !== failedSrc && /^(?:https?:\/\/|\/(?!\/)|blob:)/i.test(resolved)
    ? resolved
    : "";
  const fallbackUrl = getFallbackAvatar(name);
  const displayUrl = safeCustom || (failedSrc !== fallbackUrl ? fallbackUrl : "");
  const style = { width: size, height: size, fontSize: Math.round(size * 0.34) };

  return displayUrl ? (
    <img
      className="shrink-0 rounded-full bg-brand-50 object-cover ring-1 ring-slate-200/70"
      style={style}
      referrerPolicy="no-referrer"
      src={displayUrl}
      alt={name + " profile photo"}
      onError={() => setFailedSrc(displayUrl)}
    />
  ) : (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-900"
      style={style}
      aria-label={name}
    >
      {initials || "?"}
    </span>
  );
}
