"""Review signals are about documentation, never proof of ownership or employment."""
import re
from collections import Counter
from ipaddress import ip_address

from pydantic import HttpUrl, ValidationError


def public_link(value):
    """Parse only. Never fetch arbitrary student-supplied URLs on the server."""
    raw = (value or "").strip()
    if not re.match(r"^https?://[^/]", raw, re.I) or re.search(r"[\s\\]", raw):
        return None
    try:
        url = HttpUrl(raw)
    except ValidationError:
        return None
    host = (url.host or "").rstrip(".").lower()
    if url.username or url.password or not host:
        return None
    try:
        address = ip_address(host.strip("[]"))
    except ValueError:
        if (not re.fullmatch(r"(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}", host)
                or host.endswith((".local", ".internal", ".localhost", ".invalid", ".test", ".example"))
                or re.search(r"(^|\.)example\.(org|com|net)$", host)):
            return None
    else:
        if not address.is_global:
            return None
    path = [part for part in (url.path or "").split("/") if part]
    if host.removeprefix("www.") in {"github.com", "gitlab.com", "bitbucket.org"}:
        if len(path) < 2 or path[0].lower() in {"orgs", "users", "topics", "features", "settings"}:
            return None
    return str(url)


def project_links(project):
    links = {}
    for field, label in (("repo_url", "Repository"), ("live_url", "Demo")):
        link = public_link(project.get(field))
        if link and link not in links.values():
            links[label] = link
    return links


def is_internship(record):
    text = f'{record.get("category", "")} {record.get("title", "")}'.replace("_", " ")
    return bool(re.search(r"\b(?:interns?|internships?|trainee)\b", text, re.I))


def internship_evidence(record):
    image = record.get("image_url") or ""
    proof = image if re.fullmatch(r"/uploads/[\w-]+\.(?:png|jpe?g|webp)", image, re.I) else public_link(image)
    signals = []
    if proof:
        signals.append("Attachment")
    if (record.get("issuer") or "").strip():
        signals.append("Organization")
    if (record.get("achieved_on") or "").strip():
        signals.append("Date")
    return {"links": {"Attachment": proof} if proof else {}, "signals": signals}


def shortlist(items, limit):
    """Rank documented evidence, keeping shared URLs available for manual team review."""
    def identity(link):
        return re.split(r"[?#]", link, 1)[0].split("://")[-1].rstrip("/").removesuffix(".git").lower()

    def sources(item):
        return {identity(url) for url in item["links"].values()}

    counts = Counter(source for item in items for source in sources(item))
    for item in items:
        item["shared_link"] = any(counts[source] > 1 for source in sources(item))
        item["suggested"] = False
        item["strength"] = len(item["signals"]) + int("Attachment" in item["signals"])
    items.sort(key=lambda item: (item["shared_link"], -item["strength"], item["key"]))
    picked = set()
    for item in items:
        if item["shared_link"] or not item["strength"] or item["owner"] in picked:
            continue
        if item["key"].startswith("achievement:") and len(item["signals"]) < 2:
            continue
        item["suggested"] = True
        picked.add(item["owner"])
        if len(picked) == limit:
            break
    items.sort(key=lambda item: not item["suggested"])
