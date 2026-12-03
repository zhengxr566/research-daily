"""Step ② — filtering, de-duplication and ranking."""
from __future__ import annotations

import hashlib
import re
import unicodedata


def norm_title(t: str) -> str:
    t = unicodedata.normalize("NFKD", t).lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def dedupe_key(c: dict) -> str:
    if c.get("doi"):
        return "doi:" + c["doi"]
    if c.get("source_ids", {}).get("arxiv"):
        return "arxiv:" + c["source_ids"]["arxiv"]
    return "title:" + norm_title(c["title"])


def all_keys(c: dict) -> set[str]:
    keys = {"title:" + norm_title(c["title"])}
    if c.get("doi"):
        keys.add("doi:" + c["doi"])
    if c.get("source_ids", {}).get("arxiv"):
        keys.add("arxiv:" + c["source_ids"]["arxiv"])
    return keys


def merge(a: dict, b: dict) -> dict:
    """Combine two records of the same paper, preferring the richer field."""
    out = dict(a)
    for k, v in b.items():
        if k == "source_ids":
            out["source_ids"] = {**b["source_ids"], **a["source_ids"]}
        elif k == "abstract":
            out[k] = a[k] if len(a.get(k) or "") >= len(v or "") else v
        elif not out.get(k) and v:
            out[k] = v
    if a["source"] != b["source"]:
        out["source"] = " + ".join(sorted({*a["source"].split(" + "), *b["source"].split(" + ")}))
    return out


def dedupe(cands: list[dict], seen_keys: set[str]) -> list[dict]:
    by_key: dict[str, dict] = {}
    alias: dict[str, str] = {}
    for c in cands:
        if not c.get("title") or len(c.get("abstract") or "") < 200:
            continue  # need a real abstract to analyse responsibly
        keys = all_keys(c)
        if keys & seen_keys:
            continue  # already published on a previous day
        hit = next((alias[k] for k in keys if k in alias), None)
        if hit:
            by_key[hit] = merge(by_key[hit], c)
            topics = by_key[hit].setdefault("_topics", set())
            topics.update(c.get("_topics", set()))
        else:
            main = dedupe_key(c)
            by_key[main] = c
            hit = main
        for k in keys:
            alias[k] = hit
    return list(by_key.values())


def relevance(c: dict, keywords: list[str]) -> int:
    """Keyword hits, title hits weighted 3x. Used as a cheap pre-filter before the LLM."""
    title, abstract = c["title"].lower(), (c.get("abstract") or "").lower()
    total = 0
    wb = "\\" + "b"  # regex word boundary
    for k in keywords:
        # whole-word match (allowing plurals), so "transit" doesn't match "transition"
        rx = re.compile(wb + re.escape(k.lower()) + "(?:e?s)?" + wb)
        total += 3 * len(rx.findall(title)) + len(rx.findall(abstract))
    return total


MIN_RELEVANCE = 4


def score(c: dict, keywords: list[str]) -> float:
    s = min(relevance(c, keywords), 12) * 1.0
    s += 1.5 if c.get("open_access") else 0
    s += 1.0 if c.get("venue") and c["venue"] != "arXiv" else 0
    s += min((c.get("citations") or 0), 20) * 0.1
    s += min(len(c.get("abstract", "")) / 600, 1.5)
    s += 6.0 if c.get("core_journal") else 0  # listed in the topic's crossref_issns
    return s


def paper_id(c: dict) -> str:
    """Stable, URL-friendly id: short slug of the title + hash of the dedupe key."""
    slug = "-".join(norm_title(c["title"]).split()[:7])[:60].strip("-") or "paper"
    h = hashlib.sha1(dedupe_key(c).encode()).hexdigest()[:8]
    return f"{slug}-{h}"
