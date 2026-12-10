#!/usr/bin/env python3
"""Offline checks for thetreeservicellc.com static HTML.

Scans HTML in this repository (no network) and reports issues as ERROR or
WARNING. Exits 1 when any ERROR is found, unless --warn-only is set.

Usage:
  python3 scripts/site-check.py
  python3 scripts/site-check.py --warn-only
  python3 scripts/site-check.py --json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from typing import Iterable
from urllib.parse import unquote, urljoin, urlparse

EXPECTED_HOST = "thetreeservicellc.com"
EXPECTED_ORIGIN = f"https://{EXPECTED_HOST}"

# Same-site hosts we will resolve as internal files. Any other host is external
# and is left unchecked (no live fetches, no false positives on third parties).
INTERNAL_HOSTS = {
    EXPECTED_HOST,
    f"www.{EXPECTED_HOST}",
    "johnsbmbtreeservice.com",
    "www.johnsbmbtreeservice.com",
    "johnsbmbtreeservice.github.io",
}

SKIP_SCHEMES = {
    "mailto",
    "tel",
    "sms",
    "javascript",
    "data",
    "blob",
    "cid",
    "about",
    "file",
}

# Error-page / verification HTML that should not appear in the sitemap and
# should not be required to have full SEO tags.
UTILITY_FILENAMES = {
    "404.html",
    "404.htm",
    "403.html",
    "500.html",
    "503.html",
    "error.html",
    "offline.html",
    "maintenance.html",
}
GOOGLE_VERIFY_NAME = re.compile(r"^google(?:[0-9a-f]+|hostedsite)\.html$", re.I)
DANGLING_DASH = re.compile(r"[–—−-]\s*$")
LOOKS_LIKE_URL = re.compile(r"^(?:https?:)?//", re.I)

ROOT = Path(__file__).resolve().parent.parent


class Issue:
    def __init__(self, level: str, file: str, detail: str) -> None:
        self.level = level
        self.file = file
        self.detail = detail

    def as_dict(self) -> dict[str, str]:
        return {"file": self.file, "detail": self.detail}

    def __str__(self) -> str:
        return f"{self.file}: {self.detail}"


class PageParser(HTMLParser):
    """Collect titles, metas, links, images, srcsets, and JSON-LD blocks."""

    def __init__(self) -> None:
        super().__init__()
        self.title_parts: list[str] = []
        self.in_title = False
        self.metas: list[dict[str, str]] = []
        self.links: list[dict[str, str]] = []
        self.imgs: list[dict[str, str]] = []
        self.refs: list[tuple[str, str, str]] = []  # tag, attr, value
        self.jsonld: list[str] = []
        self._in_jsonld = False
        self._jsonld_parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        data = {k: (v if v is not None else "") for k, v in attrs}
        if tag == "title":
            self.in_title = True
        elif tag == "meta":
            self.metas.append(data)
        elif tag == "link":
            self.links.append(data)
        elif tag == "img":
            self.imgs.append(data)
        if tag == "script" and _is_jsonld_type(data.get("type", "")):
            self._in_jsonld = True
            self._jsonld_parts = []
        for attr in ("href", "src"):
            if attr in data and data[attr] != "":
                self.refs.append((tag, attr, data[attr]))
        if "srcset" in data and data["srcset"].strip():
            for candidate in _split_srcset(data["srcset"]):
                self.refs.append((tag, "srcset", candidate))

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self.in_title = False
        if tag == "script" and self._in_jsonld:
            self.jsonld.append("".join(self._jsonld_parts))
            self._in_jsonld = False
            self._jsonld_parts = []

    def handle_data(self, data: str) -> None:
        if self.in_title:
            self.title_parts.append(data)
        if self._in_jsonld:
            self._jsonld_parts.append(data)


def _is_jsonld_type(type_value: str) -> bool:
    value = type_value.strip().lower()
    return value == "application/ld+json" or value.startswith("application/ld+json;")


def _split_srcset(srcset: str) -> list[str]:
    urls: list[str] = []
    for part in srcset.split(","):
        piece = part.strip()
        if not piece:
            continue
        url = piece.split()[0].strip()
        if url:
            urls.append(url)
    return urls


def _rel(path: Path) -> str:
    try:
        return path.resolve().relative_to(ROOT).as_posix()
    except ValueError:
        return path.as_posix()


def is_utility_html(path: Path) -> bool:
    name = path.name.lower()
    if name in UTILITY_FILENAMES:
        return True
    if GOOGLE_VERIFY_NAME.match(name):
        return True
    try:
        head = path.read_text(encoding="utf-8", errors="replace")[:200].lstrip()
    except OSError:
        return False
    return head.startswith("google-site-verification:")


NOINDEX_ROBOTS = re.compile(
    r"""<meta\s+[^>]*name=["']robots["'][^>]*content=["'][^"']*\bnoindex\b""",
    re.I,
)


def is_noindex_html(path: Path) -> bool:
    """True when the page has <meta name="robots"> containing noindex (should not be in the sitemap)."""
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return False
    return bool(NOINDEX_ROBOTS.search(text))


def iter_html_files() -> list[Path]:
    files: list[Path] = []
    for path in ROOT.rglob("*.html"):
        if any(part in {".git", "node_modules"} for part in path.parts):
            continue
        files.append(path)
    return sorted(files, key=lambda p: _rel(p))


def page_canonical_path(path: Path) -> str:
    rel = _rel(path)
    if rel == "index.html" or rel.endswith("/index.html"):
        parent = "" if rel == "index.html" else rel[: -len("index.html")]
        return "/" + parent if parent and not parent.startswith("/") else (parent or "/")
    return "/" + rel


def expected_canonical(path: Path) -> str:
    return EXPECTED_ORIGIN + page_canonical_path(path)


def meta_content(metas: list[dict[str, str]], *, name: str | None = None, prop: str | None = None) -> str | None:
    for meta in metas:
        if name is not None and meta.get("name", "").lower() == name.lower():
            return meta.get("content")
        if prop is not None and meta.get("property", "").lower() == prop.lower():
            return meta.get("content")
    return None


def has_meta(metas: list[dict[str, str]], *, name: str | None = None, prop: str | None = None) -> bool:
    for meta in metas:
        if name is not None and meta.get("name", "").lower() == name.lower():
            return True
        if prop is not None and meta.get("property", "").lower() == prop.lower():
            return True
    return False


def canonical_href(links: list[dict[str, str]]) -> str | None:
    for link in links:
        rel = link.get("rel", "")
        tokens = {part.lower() for part in rel.split()}
        if "canonical" in tokens:
            return link.get("href")
    return None


def parse_host(url: str) -> str | None:
    parsed = urlparse(url.strip())
    if parsed.scheme in ("http", "https") or url.startswith("//"):
        return parsed.hostname
    return None


def is_internal_url(url: str) -> bool:
    host = parse_host(url)
    if host is None:
        return False
    return host.lower() in INTERNAL_HOSTS


def resolve_internal_target(url: str, from_file: Path) -> Path | None:
    """Return the repo path a same-site or relative URL should map to, or None to skip."""
    raw = url.strip()
    if not raw or raw.startswith("#"):
        return None
    parsed = urlparse(raw)
    scheme = (parsed.scheme or "").lower()
    if scheme in SKIP_SCHEMES:
        return None
    if scheme in {"http", "https"} or raw.startswith("//"):
        host = (parsed.hostname or "").lower()
        if host not in INTERNAL_HOSTS:
            return None
        url_path = unquote(parsed.path or "/")
        return _path_from_url_path(url_path)
    if scheme:
        # Unknown scheme (e.g. intent:). Leave it alone.
        return None
    # Relative or root-relative path; ignore query/fragment.
    relative = unquote(parsed.path)
    if relative == "":
        return None
    if relative.startswith("/"):
        return _path_from_url_path(relative)
    base = from_file.parent.as_uri() + "/"
    joined = urljoin(base, relative)
    mapped = Path(urlparse(joined).path)
    try:
        rel = mapped.resolve().relative_to(from_file.parent.resolve())
    except ValueError:
        # Fall back: treat as relative to repo root if resolve left the tree.
        return _path_from_url_path("/" + relative)
    return _existing_or_html_fallback(from_file.parent / rel)


def _path_from_url_path(url_path: str) -> Path:
    if not url_path or url_path == "/":
        return ROOT / "index.html"
    rel = url_path.lstrip("/")
    return _existing_or_html_fallback(ROOT / rel)


def _existing_or_html_fallback(candidate: Path) -> Path:
    if candidate.exists():
        return candidate
    # GitHub Pages serves /page as page.html or page/index.html.
    if candidate.suffix == "" or candidate.name == candidate.stem:
        html_file = candidate.with_suffix(".html")
        if html_file.exists():
            return html_file
        index_file = candidate / "index.html"
        if index_file.exists():
            return index_file
    if candidate.name == "" or str(candidate).endswith("/"):
        index_file = Path(str(candidate)) / "index.html"
        if index_file.exists():
            return index_file
    return candidate


def walk_strings(obj: object) -> Iterable[str]:
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, dict):
        for value in obj.values():
            yield from walk_strings(value)
    elif isinstance(obj, list):
        for item in obj:
            yield from walk_strings(item)


def check_site_url(url: str, location: str) -> list[tuple[str, str]]:
    """Return (level, detail) issues for a canonical/og/twitter/JSON-LD URL."""
    issues: list[tuple[str, str]] = []
    parsed = urlparse(url.strip())
    if not (parsed.scheme in {"http", "https"} or url.startswith("//")):
        return issues
    host = parsed.hostname
    if host is None:
        issues.append(("ERROR", f"{location} URL is missing a host: {url}"))
        return issues
    if host.lower() not in INTERNAL_HOSTS:
        # External URL (JSON-LD sameAs, hasMap, etc.). Do not check.
        return issues
    if (parsed.scheme or "https").lower() == "http" or url.startswith("//"):
        issues.append(("ERROR", f"{location} uses http:// (or a protocol-relative URL) instead of https://: {url}"))
    if host.lower() == "johnsbmbtreeservice.com" or host.lower() == "www.johnsbmbtreeservice.com":
        issues.append(("ERROR", f"{location} uses the johnsbmbtreeservice.com host: {url}"))
    elif host.lower() == "johnsbmbtreeservice.github.io":
        issues.append(("ERROR", f"{location} uses the johnsbmbtreeservice.github.io host instead of {EXPECTED_HOST}: {url}"))
    elif host != EXPECTED_HOST:
        issues.append(
            (
                "ERROR",
                f"{location} host must be exactly {EXPECTED_HOST} (lowercase, no www): {url}",
            )
        )
    return issues


def check_text_quality(label: str, text: str) -> list[tuple[str, str]]:
    issues: list[tuple[str, str]] = []
    value = text.strip()
    if not value:
        return issues
    if value.startswith("&"):
        issues.append(("ERROR", f"{label} starts with '&' (looks truncated): {value[:80]}"))
    elif value[0].islower():
        issues.append(("WARNING", f"{label} starts with a lowercase letter: {value[:80]}"))
    if DANGLING_DASH.search(value):
        issues.append(("WARNING", f"{label} ends with a dangling dash: {value[-40:]}"))
    return issues


def parse_sitemap_locs(sitemap: Path) -> tuple[list[str], str | None]:
    try:
        tree = ET.parse(sitemap)
    except (OSError, ET.ParseError) as exc:
        return [], f"could not parse sitemap.xml: {exc}"
    root = tree.getroot()
    # Handle default and custom namespaces by matching localname.
    locs: list[str] = []
    for el in root.iter():
        tag = el.tag
        local = tag.split("}", 1)[-1] if "}" in tag else tag
        if local == "loc" and el.text and el.text.strip():
            locs.append(el.text.strip())
    return locs, None


def loc_to_file(loc: str) -> Path | None:
    parsed = urlparse(loc)
    path = unquote(parsed.path or "/")
    return _path_from_url_path(path)


def check_file(path: Path, issues: list[Issue]) -> None:
    rel = _rel(path)
    utility = is_utility_html(path)
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError as exc:
        issues.append(Issue("ERROR", rel, f"could not read file: {exc}"))
        return

    parser = PageParser()
    try:
        parser.feed(text)
        parser.close()
    except Exception as exc:  # noqa: BLE001 - report parser failures as issues
        issues.append(Issue("ERROR", rel, f"HTML failed to parse: {exc}"))
        return

    # --- Broken internal href/src/srcset ---
    seen_missing: set[str] = set()
    for tag, attr, value in parser.refs:
        target = resolve_internal_target(value, path)
        if target is None:
            continue
        if not target.exists():
            key = f"{attr}:{value}"
            if key in seen_missing:
                continue
            seen_missing.add(key)
            display = target.resolve().relative_to(ROOT).as_posix() if _is_under_root(target) else target.as_posix()
            issues.append(
                Issue(
                    "ERROR",
                    rel,
                    f"broken internal {tag}.{attr} -> {value} (missing {display})",
                )
            )

    if utility:
        # Still check links and JSON-LD parse, but skip SEO/sitemap-oriented tags.
        for i, block in enumerate(parser.jsonld, start=1):
            _check_jsonld(rel, i, block, issues)
        return

    title = "".join(parser.title_parts)
    if not title.strip():
        issues.append(Issue("ERROR", rel, "missing or empty <title>"))
    else:
        for level, detail in check_text_quality("title", title):
            issues.append(Issue(level, rel, detail))

    desc_present = has_meta(parser.metas, name="description")
    description = meta_content(parser.metas, name="description")
    if not desc_present or description is None or not description.strip():
        issues.append(Issue("ERROR", rel, "missing or empty meta description"))
    else:
        for level, detail in check_text_quality("meta description", description):
            issues.append(Issue(level, rel, detail))

    og_title_present = has_meta(parser.metas, prop="og:title")
    og_title = meta_content(parser.metas, prop="og:title")
    if not og_title_present or og_title is None or not str(og_title).strip():
        issues.append(Issue("ERROR", rel, "missing or empty og:title"))
    else:
        for level, detail in check_text_quality("og:title", og_title):
            issues.append(Issue(level, rel, detail))

    og_desc_present = has_meta(parser.metas, prop="og:description")
    og_desc = meta_content(parser.metas, prop="og:description")
    if not og_desc_present or og_desc is None or not str(og_desc).strip():
        issues.append(Issue("ERROR", rel, "missing or empty og:description"))
    else:
        for level, detail in check_text_quality("og:description", og_desc):
            issues.append(Issue(level, rel, detail))

    for i, img in enumerate(parser.imgs, start=1):
        src = img.get("src", "") or img.get("srcset", "") or f"img[{i}]"
        if "alt" not in img:
            issues.append(Issue("ERROR", rel, f"img missing alt attribute (src={src})"))
        elif not img.get("alt", "").strip():
            issues.append(Issue("WARNING", rel, f"img has empty alt (src={src})"))

    canonical = canonical_href(parser.links)
    expected = expected_canonical(path)
    if canonical is None or not canonical.strip():
        issues.append(Issue("ERROR", rel, "missing or empty canonical link"))
    else:
        if canonical.strip() != expected:
            issues.append(
                Issue(
                    "ERROR",
                    rel,
                    f"canonical does not match the file path (expected {expected}, got {canonical.strip()})",
                )
            )
        for level, detail in check_site_url(canonical.strip(), "canonical"):
            issues.append(Issue(level, rel, detail))

    og_url_present = has_meta(parser.metas, prop="og:url")
    og_url = meta_content(parser.metas, prop="og:url")
    if not og_url_present or og_url is None or not str(og_url).strip():
        issues.append(Issue("ERROR", rel, "missing or empty og:url"))
    elif canonical and canonical.strip() and og_url.strip() != canonical.strip():
        issues.append(
            Issue(
                "ERROR",
                rel,
                f"og:url does not equal canonical (og:url={og_url.strip()}, canonical={canonical.strip()})",
            )
        )

    # Host checks on og:* and twitter:* URL values (and og:url already covered).
    for meta in parser.metas:
        key = meta.get("property") or meta.get("name") or ""
        key_l = key.lower()
        if not (key_l.startswith("og:") or key_l.startswith("twitter:")):
            continue
        content = meta.get("content", "")
        if not content or not LOOKS_LIKE_URL.search(content.strip()):
            continue
        for level, detail in check_site_url(content.strip(), key):
            issues.append(Issue(level, rel, detail))

    for i, block in enumerate(parser.jsonld, start=1):
        _check_jsonld(rel, i, block, issues)


def _is_under_root(path: Path) -> bool:
    try:
        path.resolve().relative_to(ROOT)
        return True
    except ValueError:
        return False


def _check_jsonld(rel: str, index: int, block: str, issues: list[Issue]) -> None:
    label = f"JSON-LD block {index}"
    raw = block.strip()
    if not raw:
        issues.append(Issue("ERROR", rel, f"{label} is empty"))
        return
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        issues.append(Issue("ERROR", rel, f"{label} is not valid JSON: {exc}"))
        return
    for value in walk_strings(data):
        if LOOKS_LIKE_URL.search(value.strip()):
            for level, detail in check_site_url(value.strip(), label):
                issues.append(Issue(level, rel, detail))


def check_sitemap(html_files: list[Path], issues: list[Issue]) -> None:
    sitemap = ROOT / "sitemap.xml"
    if not sitemap.exists():
        issues.append(Issue("ERROR", "sitemap.xml", "sitemap.xml is missing"))
        return

    locs, parse_error = parse_sitemap_locs(sitemap)
    if parse_error:
        issues.append(Issue("ERROR", "sitemap.xml", parse_error))
        return

    seen: set[str] = set()
    sitemap_files: set[Path] = set()
    for loc in locs:
        if loc in seen:
            issues.append(Issue("WARNING", "sitemap.xml", f"duplicate <loc>: {loc}"))
            continue
        seen.add(loc)
        for level, detail in check_site_url(loc, "sitemap <loc>"):
            issues.append(Issue(level, "sitemap.xml", detail))
        target = loc_to_file(loc)
        if target is None:
            continue
        if not target.exists():
            issues.append(
                Issue("ERROR", "sitemap.xml", f"<loc> has no matching file in the repo: {loc}")
            )
        else:
            sitemap_files.add(target.resolve())
            if is_utility_html(target):
                issues.append(
                    Issue(
                        "WARNING",
                        "sitemap.xml",
                        f"<loc> points at a utility/error/verification page that should usually be omitted: {loc}",
                    )
                )

    for path in html_files:
        if is_utility_html(path) or is_noindex_html(path):
            continue
        if path.resolve() not in sitemap_files:
            issues.append(
                Issue(
                    "ERROR",
                    _rel(path),
                    f"HTML page is not listed in sitemap.xml (expected {expected_canonical(path)})",
                )
            )


def run_checks() -> list[Issue]:
    issues: list[Issue] = []
    html_files = iter_html_files()
    if not html_files:
        issues.append(Issue("ERROR", ".", "no HTML files found in the repository"))
        return issues
    for path in html_files:
        check_file(path, issues)
    check_sitemap(html_files, issues)
    issues.sort(key=lambda i: (0 if i.level == "ERROR" else 1, i.file, i.detail))
    return issues


def format_text(issues: list[Issue]) -> str:
    errors = [i for i in issues if i.level == "ERROR"]
    warnings = [i for i in issues if i.level == "WARNING"]
    lines: list[str] = []
    if errors:
        lines.append(f"ERROR ({len(errors)})")
        for item in errors:
            lines.append(f"  {item}")
        lines.append("")
    if warnings:
        lines.append(f"WARNING ({len(warnings)})")
        for item in warnings:
            lines.append(f"  {item}")
        lines.append("")
    lines.append(f"{len(errors)} error(s), {len(warnings)} warning(s)")
    if not errors and not warnings:
        lines.append("All checks passed.")
    return "\n".join(lines)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Offline static-site checks for thetreeservicellc.com")
    parser.add_argument(
        "--warn-only",
        action="store_true",
        help="print issues but always exit 0 (do not fail on ERRORs)",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="print issues as JSON instead of text",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    issues = run_checks()
    errors = [i for i in issues if i.level == "ERROR"]
    warnings = [i for i in issues if i.level == "WARNING"]
    if args.json:
        payload = {
            "error_count": len(errors),
            "warning_count": len(warnings),
            "errors": [i.as_dict() for i in errors],
            "warnings": [i.as_dict() for i in warnings],
        }
        print(json.dumps(payload, indent=2))
    else:
        print(format_text(issues))
    if errors and not args.warn_only:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
