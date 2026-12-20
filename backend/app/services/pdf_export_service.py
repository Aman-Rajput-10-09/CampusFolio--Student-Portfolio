import base64
import html
import math
import mimetypes
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from app.core.config import get_uploads_dir
from app.schemas.studio import StudioDocument, StudioElement

BACKEND_ROOT = Path(__file__).resolve().parents[2]
PROJECT_ROOT = BACKEND_ROOT.parent
EXPORTS_DIR = get_uploads_dir() / "exports"
EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
]

CHART_COLORS = ["#C9F0F3", "#60BCE8", "#38BDF8", "#818CF8", "#34D399", "#FBBF24", "#F87171"]


def _resolve_chrome() -> str | None:
    for path in CHROME_CANDIDATES:
        if Path(path).exists():
            return path
    return None


def _inline_image_src(url: str) -> str:
    if not url:
        return ""
    if url.startswith("data:") or url.startswith("http://") or url.startswith("https://"):
        return url
    disk_path: Path | None = None
    if url.startswith("/uploads/"):
        disk_path = BACKEND_ROOT / url.lstrip("/")
    elif url.startswith("/assets/"):
        disk_path = PROJECT_ROOT / "frontend" / "public" / url.lstrip("/")
    if disk_path:
        root = BACKEND_ROOT / "uploads" if url.startswith("/uploads/") else PROJECT_ROOT / "frontend/public/assets"
        if not disk_path.resolve().is_relative_to(root.resolve()) or not disk_path.is_file():
            return ""

        mime, _ = mimetypes.guess_type(str(disk_path))
        b64 = base64.b64encode(disk_path.read_bytes()).decode("ascii")
        return f"data:{mime or 'image/png'};base64,{b64}"
    return url


def _render_svg_bar_chart(meta: dict, color: str) -> str:
    rows = meta.get("rows") or []
    series = meta.get("series") or [{"key": "count", "name": "Value", "color": "#60BCE8"}]
    if not rows:
        return ""
    w, h, pad_l, pad_b, pad_t, pad_r = 520, 190, 36, 36, 16, 16
    inner_w = w - pad_l - pad_r
    inner_h = h - pad_t - pad_b
    max_val = max(
        (float(r.get(s["key"], 0)) for r in rows for s in series),
        default=1.0,
    ) or 1.0
    group_w = inner_w / len(rows)
    bar_w = max(8.0, (group_w * 0.7) / max(len(series), 1))

    bars = []
    for i, row in enumerate(rows):
        gx = pad_l + i * group_w + group_w * 0.15
        for s_idx, ser in enumerate(series):
            val = float(row.get(ser["key"], 0))
            bh = (val / max_val) * inner_h
            bx = gx + s_idx * bar_w
            by = pad_t + inner_h - bh
            fill = ser.get("color") or CHART_COLORS[s_idx % len(CHART_COLORS)]
            bars.append(f'<rect x="{bx:.1f}" y="{by:.1f}" width="{bar_w - 2:.1f}" height="{bh:.1f}" rx="3" fill="{fill}" />')
            bars.append(f'<text x="{bx+(bar_w-2)/2:.1f}" y="{by-4:.1f}" fill="currentColor" font-size="10" text-anchor="middle">{val:g}</text>')
        label = html.escape(str(row.get(meta.get("x_key", "label"), ""))[:10])
        lx = pad_l + i * group_w + group_w / 2
        bars.append(f'<text x="{lx:.1f}" y="{h - 14}" fill="currentColor" font-size="9" text-anchor="middle">{label}</text>')

    legend_html = ""
    if len(series) > 1:
        legend_items = "".join(
            f'<span style="display:inline-flex;align-items:center;gap:4px;font-size:8.5px;margin-right:10px;color:inherit;">'
            f'<span style="width:8px;height:8px;border-radius:2px;background:{s.get("color") or CHART_COLORS[idx % len(CHART_COLORS)]};display:inline-block;"></span>'
            f'{html.escape(str(s.get("name", s.get("key", ""))))}</span>'
            for idx, s in enumerate(series)
        )
        legend_html = f'<div style="display:flex;flex-wrap:wrap;justify-content:center;margin-top:2px;">{legend_items}</div>'

    return (
        '<div style="display:flex;flex-direction:column;height:100%;">'
        f'<svg viewBox="0 0 {w} {h}" style="width:100%;flex:1;min-height:0;display:block;">'
        f'<line x1="{pad_l}" y1="{pad_t + inner_h}" x2="{w - pad_r}" y2="{pad_t + inner_h}" stroke="rgba(255,255,255,0.2)" />'
        + "".join(bars)
        + "</svg>"
        + legend_html
        + "</div>"
    )


def _render_svg_pie(meta: dict, donut: bool = False) -> str:
    rows = meta.get("rows") or []
    total = sum(float(r.get("value", 0)) for r in rows)
    if total <= 0:
        return ""
    cx, cy, r_outer = 90, 82, 62
    r_inner = 34 if donut else 0
    angle = -math.pi / 2
    paths = []
    legends = []

    for i, row in enumerate(rows):
        val = float(row.get("value", 0))
        frac = val / total
        sweep = frac * 2 * math.pi
        end = angle + sweep
        large = 1 if sweep > math.pi else 0
        x1, y1 = cx + r_outer * math.cos(angle), cy + r_outer * math.sin(angle)
        x2, y2 = cx + r_outer * math.cos(end), cy + r_outer * math.sin(end)
        fill = CHART_COLORS[i % len(CHART_COLORS)]
        if r_inner > 0:
            ix1, iy1 = cx + r_inner * math.cos(end), cy + r_inner * math.sin(end)
            ix2, iy2 = cx + r_inner * math.cos(angle), cy + r_inner * math.sin(angle)
            d = (
                f"M {x1:.2f} {y1:.2f} A {r_outer} {r_outer} 0 {large} 1 {x2:.2f} {y2:.2f} "
                f"L {ix1:.2f} {iy1:.2f} A {r_inner} {r_inner} 0 {large} 0 {ix2:.2f} {iy2:.2f} Z"
            )
        else:
            d = f"M {cx} {cy} L {x1:.2f} {y1:.2f} A {r_outer} {r_outer} 0 {large} 1 {x2:.2f} {y2:.2f} Z"
        if frac == 1:
            paths.append(f'<circle cx="{cx}" cy="{cy}" r="{(r_outer+r_inner)/2}" stroke="{fill}" stroke-width="{r_outer-r_inner}" fill="none"/>')
        else:
            paths.append(f'<path d="{d}" fill="{fill}" />')
        label = html.escape(str(row.get("name", ""))[:20])
        legends.append(
            f'<div style="display:flex;align-items:center;gap:6px;font-size:10px;color:inherit;margin-bottom:4px;">'
            f'<span style="width:9px;height:9px;border-radius:2px;background:{fill};display:inline-block;"></span>'
            f"<span>{label} ({int(round(frac * 100))}%)</span></div>"
        )
        angle = end

    return (
        '<div style="display:flex;align-items:center;gap:14px;height:100%;">'
        f'<svg viewBox="0 0 180 164" style="width:155px;height:145px;flex-shrink:0;">{"".join(paths)}</svg>'
        f'<div>{"".join(legends)}</div></div>'
    )


def _render_element_html(el: StudioElement, theme_primary: str, ink: str = "#FFFFFF") -> str:
    st = el.style
    pos_css = (
        f"position:absolute;"
        f"left:{el.position.x * 100:.3f}%;"
        f"top:{el.position.y * 100:.3f}%;"
        f"width:{el.size.width * 100:.3f}%;"
        f"height:{el.size.height * 100:.3f}%;"
        f"z-index:{el.z_index};"
        f"opacity:{st.opacity};"
        f"box-sizing:border-box;"
        f"transform:rotate({el.rotation}deg);"
        f"background:{st.background_color};"
        f"border:{st.border_width}px solid {st.border_color};"
        f"border-radius:{st.border_radius}px;"
        f"padding:{st.padding}px;"
        f"color:{st.color};"
        f"font-family:'{st.font_family}',Inter,system-ui,sans-serif;"
        f"font-size:{st.font_size}pt;"
        f"font-weight:{st.font_weight};"
        f"font-style:{st.font_style};"
        f"text-align:{st.text_align};"
        f"line-height:{st.line_height};"
        f"letter-spacing:{st.letter_spacing}px;"
        f"overflow:hidden;overflow-wrap:anywhere;"
    )

    if el.type in ("shape", "divider"):
        return f'<div style="{pos_css}"></div>'

    if el.type == "image":
        src = _inline_image_src(el.content)
        alt = html.escape(str((el.meta or {}).get("alt", "")))
        return f'<div style="{pos_css}"><img src="{html.escape(src)}" alt="{alt}" style="width:100%;height:100%;object-fit:{st.object_fit};border-radius:{st.border_radius}px;display:block;" /></div>'

    if el.type in ("heading", "text", "header", "footer", "page_number"):
        text = html.escape(el.content).replace("\n", "<br/>")
        return f'<div style="{pos_css}">{text}</div>'

    if el.type == "toc":
        entries = (el.meta or {}).get("entries") or []
        cols = 1 if len(entries) <= 18 else 2
        point_size = 14 if cols == 1 else 10.5
        items = "".join(
            f'<div style="break-inside:avoid;display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid rgba(255,255,255,0.18);padding-bottom:6px;margin-bottom:8px;">'
            f'<span style="font-size:{point_size}pt;color:inherit;">{html.escape(str(e.get("title", "")))}</span>'
            f'<strong style="white-space:nowrap;font-size:{point_size}pt;color:{theme_primary};">{html.escape(str(e.get("page", "")))}</strong></div>'
            for e in entries
        )
        return f'<div style="{pos_css}column-count:{cols};column-gap:22px;">{items}</div>'

    if el.type == "statistics_card":
        val = html.escape(str((el.meta or {}).get("value", "")))
        cap = html.escape(str((el.meta or {}).get("caption", "")))
        return (
            f'<div style="{pos_css}display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;">'
            f'<div style="font-size:24pt;font-weight:800;line-height:1.1;color:{st.color};">{val}</div>'
            f'<div style="font-size:9pt;font-weight:700;color:{ink};margin-top:4px;text-transform:uppercase;letter-spacing:1px;">{html.escape(el.content)}</div>'
            f'<div style="font-size:7.5pt;color:#94A3B8;margin-top:2px;">{cap}</div></div>'
        )

    if el.type == "bar_chart":
        chart_svg = _render_svg_bar_chart(el.meta or {}, st.color)
        return (
            f'<div style="{pos_css}display:flex;flex-direction:column;">'
            f'<div style="font-size:9pt;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;color:{ink};">{html.escape(el.content)}</div>'
            f'<div style="flex:1;min-height:0;">{chart_svg}</div></div>'
        )

    if el.type in ("pie_chart", "donut_chart"):
        pie_svg = _render_svg_pie(el.meta or {}, donut=(el.type == "donut_chart"))
        return (
            f'<div style="{pos_css}display:flex;flex-direction:column;">'
            f'<div style="font-size:9pt;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px;color:{ink};">{html.escape(el.content)}</div>'
            f'<div style="flex:1;min-height:0;">{pie_svg}</div></div>'
        )

    if el.type == "faculty_profile_card":
        m = el.meta or {}
        av = _inline_image_src(str(m.get("avatar_url") or ""))
        av_html = (
            f'<img src="{html.escape(av)}" style="width:52px;height:52px;border-radius:50%;object-fit:cover;border:2px solid {theme_primary};flex-shrink:0;" />'
            if av
            else f'<div style="width:52px;height:52px;border-radius:50%;background:{theme_primary};color:#141618;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;">{html.escape(str(m.get("full_name", "F"))[:2].upper())}</div>'
        )
        return (
            f'<div style="{pos_css}display:flex;align-items:center;gap:12px;">'
            f"{av_html}"
            f'<div style="min-width:0;">'
            f'<div style="font-size:11pt;font-weight:700;color:#FFFFFF;">{html.escape(str(m.get("full_name", el.content)))}</div>'
            f'<div style="font-size:8.5pt;color:{theme_primary};margin-top:2px;">{html.escape(str(m.get("designation", "")))}</div>'
            f'<div style="font-size:7.5pt;color:#94A3B8;margin-top:2px;">{html.escape(str(m.get("specialization", "")))}</div>'
            f"</div></div>"
        )

    if el.type == "student_profile_card":
        m = el.meta or {}
        av = _inline_image_src(str(m.get("avatar_url") or ""))
        av_html = (
            f'<img src="{html.escape(av)}" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid {theme_primary};flex-shrink:0;" />'
            if av
            else ""
        )
        score = f'Score {m["overall_score"]:.1f}' if isinstance(m.get("overall_score"), (int, float)) else ""
        cgpa = f'CGPA {m["cgpa"]:.2f}' if isinstance(m.get("cgpa"), (int, float)) else ""
        badges = " • ".join([b for b in (score, cgpa) if b])
        projs = "".join(
            f'<div style="font-size:8.5pt;color:#E2E8F0;margin-top:4px;"><strong>Project:</strong> {html.escape(str(p.get("title", "")))} — {html.escape(str(p.get("description", ""))[:120])}</div>'
            for p in (m.get("projects") or [])[:2]
        )
        achs = "".join(
            f'<div style="font-size:8.5pt;color:{theme_primary};margin-top:3px;"><strong>★</strong> {html.escape(str(a.get("title", "")))}</div>'
            for a in (m.get("achievements") or [])[:2]
        )
        skills = "".join(
            f'<span style="display:inline-block;font-size:7pt;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);color:{theme_primary};margin-right:4px;margin-top:6px;">{html.escape(str(sk))}</span>'
            for sk in (m.get("skills") or [])[:6]
        )
        rank = f'#{m["rank"]} ' if m.get("rank") else ""
        return (
            f'<div style="{pos_css}display:flex;flex-direction:column;justify-content:space-between;">'
            f'<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">'
            f'<div><div style="font-size:15pt;font-weight:800;color:#FFFFFF;">{rank}{html.escape(str(m.get("full_name", el.content)))}</div>'
            f'<div style="font-size:8pt;color:#94A3B8;margin-top:2px;">{html.escape(str(m.get("roll_number", "")))} • Year {m.get("year_of_study", "")} • {html.escape(badges)}</div>'
            f'<div style="font-size:9.5pt;color:{theme_primary};font-weight:600;margin-top:6px;">{html.escape(str(m.get("headline", "")))}</div></div>'
            f"{av_html}</div>"
            f'<div style="margin-top:6px;">{projs}{achs}</div>'
            f'<div>{skills}</div></div>'
        )

    text = html.escape(el.content).replace("\n", "<br/>")
    return f'<div style="{pos_css}">{text}</div>'


def render_studio_document_html(doc: StudioDocument) -> str:
    pages_html = []
    for page in doc.pages:
        bg_css = f"background:{page.background.color};"
        if page.background.type == "gradient" and page.background.gradient:
            bg_css = f"background:{page.background.gradient};"
        elif page.background.type == "image" and page.background.image_url:
            src = _inline_image_src(page.background.image_url)
            bg_css = f"background:url('{src}') center/cover no-repeat;"

        els = "".join(
            _render_element_html(el, doc.theme.primary_color, doc.theme.text_color)
            for el in sorted(page.elements, key=lambda e: e.z_index)
        )
        pages_html.append(
            f'<section class="page" style="position:relative;width:{page.width_mm}mm;height:{page.height_mm}mm;overflow:hidden;page-break-after:always;{bg_css}">{els}</section>'
        )

    return (
        "<!doctype html><html><head><meta charset='utf-8'/>"
        f"<title>{html.escape(doc.title)}</title>"
        "<link href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap' rel='stylesheet'/>"
        "<style>"
        "@page { size: A4 portrait; margin: 0; }"
        "html,body { margin:0; padding:0; background:#141618; -webkit-print-color-adjust:exact; print-color-adjust:exact; }"
        ".page:last-child { page-break-after:auto; }"
        "</style></head><body>"
        + "".join(pages_html)
        + "</body></html>"
    )


def export_studio_document_to_pdf(doc: StudioDocument, job_id: str) -> tuple[str, int]:
    """Render a StudioDocument to a real selectable-text A4 PDF using headless Chrome."""
    chrome = _resolve_chrome()
    if chrome is None:
        raise RuntimeError("Headless Chrome / Chromium not found on this machine.")

    html_content = render_studio_document_html(doc)
    pdf_path = EXPORTS_DIR / f"{job_id}.pdf"
    with tempfile.TemporaryDirectory(prefix="annual-pdf-") as tmp:
        html_path = Path(tmp) / "issue.html"
        html_path.write_text(html_content, encoding="utf-8")
        cmd = [
            chrome, "--headless=new", "--disable-gpu", "--disable-background-networking",
            f"--user-data-dir={tmp}/profile", "--no-pdf-header-footer",
            f"--print-to-pdf={pdf_path}", html_path.as_uri(),
        ]
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    if result.returncode != 0 or not pdf_path.exists():
        raise RuntimeError(f"PDF export failed: {result.stderr[:300]}")

    return f"/uploads/exports/{job_id}.pdf", len(doc.pages)
