"""Manual mode, daily: publish a day's hotspots, events and short paper summaries.

    python pipeline/run_daily.py --date D --topics city --export work/candidates-D.json
    python pipeline/news.py --date D
    # write work/daily-D.json (format below), then:
    python pipeline/import_daily.py work/candidates-D.json work/daily-D.json --news work/news-D.json

daily-D.json:
{
  "date": "2026-12-05",
  "overview": {"en": "...", "zh": "...", "zh-hant": "...", "ja": "..."},
  "hotspots": [{"id": "h1", "title": {...}, "summary": {...}, "themes": ["transit"], "paper_ids": ["<candidate id>", ...]}],
  "events": [{"id": "e1", "title": {...}, "summary": {...}, "themes": ["climate"], "region": "china",
              "source": "Outlet", "url": "https://...", "published": "2026-12-05", "hotspot_ids": ["h1"],
              "outlets": 3, "criteria": ["outlets", "official"]}],
  "papers": {"<candidate id>": {"en": {"title": "...", "tldr": "...", "keywords": [...]}, "zh": {...}, "zh-hant": {...}, "ja": {...}}}
}
Keep it brief: one-sentence summaries; "link" (a one-line research note) is optional.
themes: 1-3 slugs from data/themes.json, used by the insights charts.
criteria (social hotspot rule S3, at least one): "outlets" (2+ independent outlets), "casualty"
(multiple deaths or a major disaster), "official" (government policy/plan, or a major
infrastructure opening/launch). outlets: distinct outlets for the story in news-D.json.
--news stores the day's search coverage (and paper coverage from the candidates) in the report.
Writes data/papers/<id>.json (topics ["city"]) and data/daily/<date>.json.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["en", "zh", "zh-hant", "ja"]
CRITERIA = {"outlets", "casualty", "official"}
REGIONS = {"global", "china", "japan", "asia", "europe", "americas", "other"}


def check_l(errors: list, where: str, x) -> None:
    if not isinstance(x, dict) or any(not x.get(l) for l in LANGS):
        errors.append(f"{where}: needs text in {LANGS}")


def coverage(news: dict, cands: dict, papers: dict, hotspots: list[dict], themes: list[dict]) -> dict:
    """News search coverage plus paper coverage. papers_candidates = on-topic papers in the lookback
    window (before the per-day cap); by_theme papers = papers in that day's hotspots tagged with the theme."""
    def theme_papers(slug: str) -> int:
        return len({pid for h in hotspots if slug in h.get("themes", []) for pid in h.get("paper_ids", [])})
    return {
        "queries": news["queries"], "failed": news.get("failed", []), "items": news["items"], "stories": news["stories"],
        "multi_outlet_stories": news["multi_outlet_stories"],
        "papers_candidates": max((c.get("pool") or 0 for c in cands.values()), default=0) or len(cands),
        "papers_selected": len(papers),
        "by_theme": {th["slug"]: {"stories": news["by_theme"].get(th["slug"], {}).get("stories", 0),
                                  "papers": theme_papers(th["slug"])} for th in themes},
    }


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("candidates")
    ap.add_argument("daily")
    ap.add_argument("--news", help="work/news-D.json from news.py: adds search coverage to the report")
    ap.add_argument("--model", default="claude (manual, Claude Code session)")
    args = ap.parse_args()

    cands = {c["id"]: c for c in json.loads(Path(args.candidates).read_text(encoding="utf-8"))}
    d = json.loads(Path(args.daily).read_text(encoding="utf-8"))
    papers = d.get("papers", {})
    existing = {p.stem for p in (ROOT / "data" / "papers").glob("*.json")}
    themes = json.loads((ROOT / "data" / "themes.json").read_text(encoding="utf-8"))
    theme_slugs = {t["slug"] for t in themes}

    errors: list[str] = []
    date = d.get("date", "")
    if len(date) != 10:
        errors.append("date must be YYYY-MM-DD")
    check_l(errors, "overview", d.get("overview"))
    hids = set()
    for h in d.get("hotspots", []):
        hids.add(h["id"])
        check_l(errors, f"hotspot {h['id']} title", h.get("title"))
        check_l(errors, f"hotspot {h['id']} summary", h.get("summary"))
        if not h.get("themes") or set(h["themes"]) - theme_slugs:
            errors.append(f"hotspot {h['id']}: themes must be 1-3 of {sorted(theme_slugs)}")
        for pid in h.get("paper_ids", []):
            if pid not in papers and pid not in existing:
                errors.append(f"hotspot {h['id']}: paper {pid} has no summary and is not published")
    for e in d.get("events", []):
        for k in ("title", "summary"):
            check_l(errors, f"event {e['id']} {k}", e.get(k))
        if e.get("link"):
            check_l(errors, f"event {e['id']} link", e.get("link"))
        if not e.get("themes") or set(e["themes"]) - theme_slugs:
            errors.append(f"event {e['id']}: themes must be 1-3 of {sorted(theme_slugs)}")
        if e.get("region") not in REGIONS:
            errors.append(f"event {e['id']}: region must be one of {sorted(REGIONS)}")
        for k in ("source", "url", "published"):
            if not e.get(k):
                errors.append(f"event {e['id']}: missing {k}")
        crit = e.get("criteria") or []
        if not crit or set(crit) - CRITERIA:
            errors.append(f"event {e['id']}: criteria must be 1+ of {sorted(CRITERIA)}")
        if "outlets" in crit and (e.get("outlets") or 0) < 2:
            errors.append(f"event {e['id']}: criterion 'outlets' needs outlets >= 2")
        bad = [x for x in e.get("hotspot_ids", []) if x not in hids]
        if bad:
            errors.append(f"event {e['id']}: unknown hotspots {bad}")
    for pid, a in papers.items():
        if pid not in cands:
            errors.append(f"paper {pid}: not in candidates")
        for l in LANGS:
            x = a.get(l, {})
            if not x.get("title") or not x.get("tldr") or not x.get("keywords"):
                errors.append(f"paper {pid} [{l}]: needs title, tldr, keywords")
    if errors:
        sys.exit("validation failed:\n  " + "\n  ".join(errors))

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    (ROOT / "data" / "papers").mkdir(parents=True, exist_ok=True)
    for pid, a in papers.items():
        c = cands[pid]
        paper = {
            "id": pid, "title": c["title"], "authors": c["authors"], "venue": c.get("venue"),
            "published": c.get("published") or date, "doi": c.get("doi"), "url": c.get("url"), "pdf_url": c.get("pdf_url"),
            "source": c["source"], "source_ids": c.get("source_ids", {}), "topics": ["city"], "digest_date": date,
            "citations": c.get("citations"), "open_access": c.get("open_access"),
            "journal_impact": c.get("journal_impact"), "journal_h_index": c.get("journal_h_index"),
            "abstract_source": c["abstract"],
            "analysis": {l: {"title": a[l]["title"], "tldr": a[l]["tldr"], "keywords": a[l]["keywords"]} for l in LANGS},
            "model": args.model, "generated_at": now,
        }
        (ROOT / "data" / "papers" / f"{pid}.json").write_text(json.dumps(paper, ensure_ascii=False, indent=2), encoding="utf-8")
    report = {k: d[k] for k in ("date", "overview", "hotspots", "events")}
    if args.news:
        report["coverage"] = coverage(json.loads(Path(args.news).read_text(encoding="utf-8"))["coverage"], cands, papers, d["hotspots"], themes)
    out = ROOT / "data" / "daily" / f"{date}.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {len(papers)} papers and {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
