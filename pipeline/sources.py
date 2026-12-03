"""Step ① — paper collection from OpenAlex, arXiv, with Crossref / Semantic Scholar enrichment.

Every fetcher returns a list of normalised "candidate" dicts:
    {title, abstract, authors, venue, published, doi, url, pdf_url, source, source_ids, open_access, citations}
"""
from __future__ import annotations

import os
import time
import xml.etree.ElementTree as ET
from datetime import date

import requests

UA = "ResearchDaily/0.1 (multilingual research digest)"
session = requests.Session()
session.headers["User-Agent"] = UA


def _get(url: str, params: dict | None = None, headers: dict | None = None, retries: int = 3) -> requests.Response:
    for attempt in range(retries):
        try:
            r = session.get(url, params=params, headers=headers, timeout=30)
            if r.status_code == 429 or r.status_code >= 500:
                time.sleep(2 ** attempt * 3)
                continue
            r.raise_for_status()
            return r
        except requests.RequestException:
            if attempt == retries - 1:
                raise
            time.sleep(2 ** attempt * 3)
    r.raise_for_status()
    return r


def normalize_doi(doi: str | None) -> str | None:
    if not doi:
        return None
    doi = doi.strip().lower()
    for prefix in ("https://doi.org/", "http://doi.org/", "doi:"):
        if doi.startswith(prefix):
            doi = doi[len(prefix):]
    return doi or None


# ---------------------------------------------------------------- OpenAlex
def _openalex_abstract(inv: dict | None) -> str:
    """OpenAlex stores abstracts as an inverted index {word: [positions]}."""
    if not inv:
        return ""
    pos: dict[int, str] = {}
    for word, idxs in inv.items():
        for i in idxs:
            pos[i] = word
    return " ".join(pos[i] for i in sorted(pos))


def fetch_openalex(query: str, since: date, until: date, per_page: int = 50) -> list[dict]:
    params = {
        "search": query,
        "filter": f"from_publication_date:{since},to_publication_date:{until},has_abstract:true,type:article|preprint|review",
        "sort": "publication_date:desc",
        "per-page": per_page,
    }
    if os.getenv("OPENALEX_EMAIL"):
        params["mailto"] = os.environ["OPENALEX_EMAIL"]
    if os.getenv("OPENALEX_API_KEY"):
        params["api_key"] = os.environ["OPENALEX_API_KEY"]
    data = _get("https://api.openalex.org/works", params).json()
    out = []
    for w in data.get("results", []):
        loc = w.get("primary_location") or {}
        src = loc.get("source") or {}
        oa = w.get("open_access") or {}
        out.append({
            "title": (w.get("title") or "").strip(),
            "abstract": _openalex_abstract(w.get("abstract_inverted_index")),
            "authors": [a["author"]["display_name"] for a in w.get("authorships", []) if a.get("author")],
            "venue": src.get("display_name"),
            "published": w.get("publication_date"),
            "doi": normalize_doi(w.get("doi")),
            "url": loc.get("landing_page_url") or w.get("doi") or w.get("id"),
            "pdf_url": loc.get("pdf_url") or oa.get("oa_url"),
            "source": "OpenAlex",
            "source_ids": {"openalex": w.get("id", "").rsplit("/", 1)[-1]},
            "open_access": bool(oa.get("is_oa")),
            "citations": w.get("cited_by_count"),
            "concepts": [t.get("display_name", "") for t in (w.get("topics") or [])[:5]],
        })
    return out


# ---------------------------------------------------------------- arXiv
ATOM = {"a": "http://www.w3.org/2005/Atom", "arxiv": "http://arxiv.org/schemas/atom"}


def fetch_arxiv(search_query: str, since: date, max_results: int = 60) -> list[dict]:
    params = {"search_query": search_query, "sortBy": "submittedDate", "sortOrder": "descending", "max_results": max_results}
    xml = _get("https://export.arxiv.org/api/query", params).text
    root = ET.fromstring(xml)
    out = []
    for e in root.findall("a:entry", ATOM):
        published = (e.findtext("a:published", "", ATOM) or "")[:10]
        if published and published < since.isoformat():
            continue
        arxiv_id = (e.findtext("a:id", "", ATOM) or "").rsplit("/abs/", 1)[-1]
        base_id = arxiv_id.split("v")[0] if "v" in arxiv_id else arxiv_id
        pdf = next((l.get("href") for l in e.findall("a:link", ATOM) if l.get("title") == "pdf"), None)
        doi = e.findtext("arxiv:doi", None, ATOM)
        jref = e.findtext("arxiv:journal_ref", None, ATOM)
        out.append({
            "title": " ".join((e.findtext("a:title", "", ATOM) or "").split()),
            "abstract": " ".join((e.findtext("a:summary", "", ATOM) or "").split()),
            "authors": [a.findtext("a:name", "", ATOM) for a in e.findall("a:author", ATOM)],
            "venue": jref or "arXiv",
            "published": published,
            "doi": normalize_doi(doi) or f"10.48550/arxiv.{base_id}".lower(),
            "url": f"https://arxiv.org/abs/{base_id}",
            "pdf_url": pdf,
            "source": "arXiv",
            "source_ids": {"arxiv": base_id},
            "open_access": True,
            "citations": None,
            "concepts": [c.get("term", "") for c in e.findall("a:category", ATOM)],
        })
    time.sleep(3)  # arXiv asks for ≥3 s between calls
    return out


# ---------------------------------------------------------------- enrichment
def enrich_crossref(c: dict) -> None:
    """Fill venue / date from Crossref when the DOI is a registered publisher DOI."""
    doi = c.get("doi")
    if not doi or doi.startswith("10.48550/"):
        return
    params = {"mailto": os.environ["CROSSREF_MAILTO"]} if os.getenv("CROSSREF_MAILTO") else None
    try:
        msg = _get(f"https://api.crossref.org/works/{requests.utils.quote(doi)}", params, retries=1).json()["message"]
    except Exception:
        return
    if msg.get("container-title"):
        c["venue"] = msg["container-title"][0]
    parts = (msg.get("published") or {}).get("date-parts") or [[]]
    if len(parts[0]) == 3:
        y, m, d = parts[0]
        c["published"] = f"{y:04d}-{m:02d}-{d:02d}"


def enrich_semantic_scholar(c: dict) -> None:
    """Citation count (and TLDR, if available) from Semantic Scholar."""
    doi = c.get("doi")
    if not doi:
        return
    headers = {"x-api-key": os.environ["S2_API_KEY"]} if os.getenv("S2_API_KEY") else None
    try:
        r = _get(f"https://api.semanticscholar.org/graph/v1/paper/DOI:{doi}", {"fields": "citationCount,tldr,externalIds"}, headers, retries=1).json()
    except Exception:
        return
    if r.get("citationCount") is not None:
        c["citations"] = r["citationCount"]
    if (r.get("externalIds") or {}).get("CorpusId"):
        c["source_ids"]["s2"] = str(r["externalIds"]["CorpusId"])
    if not headers:
        time.sleep(1.1)  # unauthenticated S2 is ~1 req/s
