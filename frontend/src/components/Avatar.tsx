import { useState } from "react";

export function Avatar({ name, src, size = 48 }: { name: string; src?: string | null; size?: number }) {
  const [failed, setFailed] = useState("");
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
  const api = import.meta.env.VITE_API_URL;
  const url = src?.startsWith("/uploads/") && api ? new URL(src, new URL(api, window.location.origin)).href : src;
  const style = { width: size, height: size, fontSize: Math.round(size * 0.34) };
  return url && url !== failed && /^(?:https?:\/\/|\/(?!\/)|blob:)/i.test(url)
    ? <img className="shrink-0 rounded-full bg-brand-50 object-cover" style={style} referrerPolicy="no-referrer"
        src={url} alt={name + " profile photo"} onError={() => setFailed(url)} />
    : <span className="inline-grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-900"
        style={style} aria-label={name}>{initials || "?"}</span>;
}
