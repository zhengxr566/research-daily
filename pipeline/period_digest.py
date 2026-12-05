"""Dump a period's daily reports (hotspots, events, paper summaries) for writing a review.

    python pipeline/period_digest.py weekly 2026-W49
    python pipeline/period_digest.py monthly 2026-12
    python pipeline/period_digest.py yearly 2026

Prints the material as plain text, plus a JSON skeleton for data/<kind>/<period>.json
(kind, period, start, end, updated, daily_dates, paper_ids) to fill in with the review text.
"""
from __future__ import annotations

import json
import sys
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def bounds(kind: str, period: str) -> tuple[date, date]:
    if kind == "weekly":
        y, w = period.split("-W")
        start = date.fromisocalendar(int(y), int(w), 1)
        return start, start + timedelta(days=6)
    if kind == "monthly":
        y, m = map(int, period.split("-"))
        nxt = date(y + (m == 12), m % 12 + 1, 1)
        return date(y, m, 1), nxt - timedelta(days=1)
    if kind == "yearly":
        return date(int(period), 1, 1), date(int(period), 12, 31)
    raise SystemExit("kind must be weekly | monthly | yearly")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    kind, period = sys.argv[1], sys.argv[2]
    start, end = bounds(kind, period)
    dailies = []
    for f in sorted((ROOT / "data" / "daily").glob("*.json")):
        if start.isoformat() <= f.stem <= end.isoformat():
            dailies.append(json.loads(f.read_text(encoding="utf-8")))
    papers = {}
    for f in (ROOT / "data" / "papers").glob("*.json"):
        p = json.loads(f.read_text(encoding="utf-8"))
        if start.isoformat() <= p["digest_date"] <= end.isoformat():
            papers[p["id"]] = p

    for d in dailies:
        print(f"\n===== {d['date']} =====\n{d['overview'].get('en', '')}")
        for h in d["hotspots"]:
            print(f"\n[HOTSPOT {h['id']}] {h['title'].get('en')}\n  {h['summary'].get('en')}")
            for pid in h["paper_ids"]:
                p = papers.get(pid)
                if p:
                    print(f"  - {p['title']} ({p.get('venue')}): {p['analysis'].get('en', {}).get('tldr', '')}")
        for e in d["events"]:
            print(f"\n[EVENT {e['id']} · {e['region']} · {e['source']}] {e['title'].get('en')}\n  {e['summary'].get('en')}\n  link: {e['link'].get('en')}  -> {e['hotspot_ids']}")
    if kind == "yearly":  # also list existing monthly reviews
        for f in sorted((ROOT / "data" / "monthly").glob(f"{period}-*.json")):
            r = json.loads(f.read_text(encoding="utf-8"))
            print(f"\n[MONTHLY {r['period']}] {r['review'].get('en', {}).get('headline')}")

    skel = {
        "kind": kind, "period": period, "start": start.isoformat(), "end": end.isoformat(),
        "updated": date.today().isoformat(), "daily_dates": [d["date"] for d in dailies],
        "paper_ids": sorted(papers, key=lambda i: papers[i]["digest_date"]),
        "review": {"en": {"headline": "", "overview": "", "hotspots": [], "events": [], "connections": [], "gaps": [], "outlook": ""}},
    }
    print("\n----- skeleton -----")
    print(json.dumps(skel, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
