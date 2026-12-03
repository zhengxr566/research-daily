"""Weekly Review: synthesise the last 7 days of papers into a multilingual trend report.

    python pipeline/weekly.py                    # week ending today
    python pipeline/weekly.py --end 2026-12-06
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from envfile import load_env  # noqa: E402

load_env()
ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--end", default=datetime.now(timezone.utc).date().isoformat())
    args = ap.parse_args()
    end = date.fromisoformat(args.end)
    start = end - timedelta(days=6)

    papers = []
    for f in (ROOT / "data" / "papers").glob("*.json"):
        p = json.loads(f.read_text(encoding="utf-8"))
        if not p.get("demo") and start.isoformat() <= p["digest_date"] <= end.isoformat() and "en" in p["analysis"]:
            papers.append(p)
    if len(papers) < 3:
        print(f"only {len(papers)} papers between {start} and {end}; skipping weekly review")
        return

    from analyze import weekly_review

    papers.sort(key=lambda p: p["digest_date"])
    iso = end.isocalendar()
    week = f"{iso.year}-W{iso.week:02d}"
    out = {"week": week, "start": start.isoformat(), "end": end.isoformat(), "paper_ids": [p["id"] for p in papers], "review": weekly_review(papers)}
    path = ROOT / "data" / "weekly" / f"{week}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {path.relative_to(ROOT)} ({len(papers)} papers)")


if __name__ == "__main__":
    main()
