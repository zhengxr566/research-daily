"""Journal impact lookup, cached in data/journals.json.

Metric: OpenAlex `summary_stats.2yr_mean_citedness` — citations in a year to the journal's
works from the two previous years, divided by the number of those works. It is computed the
same way as the Journal Impact Factor but from OpenAlex's open citation data, so values differ
somewhat from Clarivate's JIF. The h-index is stored as a secondary signal.

Journal metrics change slowly, so each ISSN is looked up at most once per `MAX_AGE_DAYS`.
If OpenAlex is unavailable (e.g. daily quota used up) the cache is used as-is and journals
without an entry are ranked after those with a known impact.
"""
from __future__ import annotations

import json
import os
from datetime import date, timedelta
from pathlib import Path

from sources import _get

CACHE = Path(__file__).resolve().parent.parent / "data" / "journals.json"
MAX_AGE_DAYS = 90
BATCH = 40  # ISSNs per OpenAlex request (OR filter)


def load() -> dict:
    return json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}


def save(cache: dict) -> None:
    CACHE.write_text(json.dumps(dict(sorted(cache.items())), ensure_ascii=False, indent=1), encoding="utf-8")


def refresh(issns: set[str], cache: dict) -> dict:
    """Fetch metrics for ISSNs that are missing or stale. Returns the (updated) cache."""
    today = date.today()
    cutoff = (today - timedelta(days=MAX_AGE_DAYS)).isoformat()
    todo = sorted(i for i in issns if i and (i not in cache or cache[i].get("updated", "") < cutoff))
    if not todo:
        return cache
    print(f"[journals] looking up {len(todo)} ISSNs on OpenAlex")
    for k in range(0, len(todo), BATCH):
        chunk = todo[k:k + BATCH]
        params = {"filter": "issn:" + "|".join(chunk), "per-page": 200, "select": "display_name,issn,summary_stats"}
        if os.getenv("OPENALEX_EMAIL"):
            params["mailto"] = os.environ["OPENALEX_EMAIL"]
        if os.getenv("OPENALEX_API_KEY"):
            params["api_key"] = os.environ["OPENALEX_API_KEY"]
        try:
            results = _get("https://api.openalex.org/sources", params, retries=1).json().get("results", [])
        except Exception as e:
            print(f"  ! journal lookup failed ({e}); using cached values only")
            break
        found = set()
        for s in results:
            stats = s.get("summary_stats") or {}
            entry = {
                "name": s.get("display_name"),
                "impact": round(stats["2yr_mean_citedness"], 2) if stats.get("2yr_mean_citedness") is not None else None,
                "h_index": stats.get("h_index"),
                "updated": today.isoformat(),
            }
            for i in s.get("issn") or []:
                cache[i.upper()] = entry
                found.add(i.upper())
        for i in chunk:  # remember misses too, so they are not re-queried every day
            if i not in found:
                cache[i] = {"name": None, "impact": None, "h_index": None, "updated": today.isoformat()}
    save(cache)
    return cache


def lookup(c: dict, cache: dict) -> tuple[float | None, int | None]:
    """Best (impact, h_index) over a candidate's ISSNs; (None, None) when unknown."""
    entries = [cache[i] for i in c.get("issns", []) if i in cache and cache[i].get("impact") is not None]
    if not entries:
        return None, None
    best = max(entries, key=lambda e: e["impact"])
    return best["impact"], best.get("h_index")
