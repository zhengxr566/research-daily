"""Manual (API-free) mode, step 2: turn hand-written analyses into published paper files.

    python pipeline/run_daily.py --export work/candidates.json     # step 1: fetch + rank
    # write work/analyses.json: {"<candidate id>": {"topics": [...], "en": {...}, "zh": {...}, "zh-hant": {...}, "ja": {...}}}
    python pipeline/import_manual.py work/candidates.json work/analyses.json --featured <id> [--reviewed-by "Name"]

Optional per paper in analyses.json: "reviewed_by": "Name" (overrides --reviewed-by) and
"editor_note": {"en": "...", "zh": "..."} -- only set reviewed_by after actually checking the
analysis against the paper; the site shows it as a human-review mark.

Each analysis must follow the same fields as analyze.ANALYSIS_SCHEMA, so manual and
automatic papers are indistinguishable to the website.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAPERS = ROOT / "data" / "papers"
LANGS = ["en", "zh", "zh-hant", "ja"]
FIELDS = ["title", "tldr", "background", "objective", "methodology", "findings", "contributions", "limitations", "commentary", "keywords"]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("candidates")
    ap.add_argument("analyses")
    ap.add_argument("--featured", help="candidate id to feature")
    ap.add_argument("--model", default="claude (manual, Claude Code session)")
    ap.add_argument("--reviewed-by", help="editor who checked these analyses against the papers")
    args = ap.parse_args()

    cands = {c["id"]: c for c in json.loads(Path(args.candidates).read_text(encoding="utf-8"))}
    analyses = json.loads(Path(args.analyses).read_text(encoding="utf-8"))
    topics = {t["slug"] for t in json.loads((ROOT / "data" / "topics.json").read_text(encoding="utf-8"))["topics"]}

    errors = []
    for pid, a in analyses.items():
        if pid not in cands:
            errors.append(f"{pid}: not in candidates")
            continue
        for lang in LANGS:
            missing = [f for f in FIELDS if f not in a.get(lang, {})]
            if missing:
                errors.append(f"{pid} [{lang}]: missing {missing}")
        bad = [t for t in a.get("topics", []) if t not in topics]
        if bad or not a.get("topics"):
            errors.append(f"{pid}: invalid topics {a.get('topics')}")
    if errors:
        sys.exit("validation failed:\n  " + "\n  ".join(errors))

    PAPERS.mkdir(parents=True, exist_ok=True)
    for pid, a in analyses.items():
        c = cands[pid]
        paper = {
            "id": pid,
            "title": c["title"],
            "authors": c["authors"],
            "venue": c.get("venue"),
            "published": c.get("published") or c["digest_date"],
            "doi": c.get("doi"),
            "url": c.get("url"),
            "pdf_url": c.get("pdf_url"),
            "source": c["source"],
            "source_ids": c.get("source_ids", {}),
            "topics": a["topics"],
            "digest_date": c["digest_date"],
            "citations": c.get("citations"),
            "open_access": c.get("open_access"),
            "journal_impact": c.get("journal_impact"),
            "journal_h_index": c.get("journal_h_index"),
            "abstract_source": c["abstract"],
            "analysis": {lang: {f: a[lang][f] for f in FIELDS} for lang in LANGS},
            "model": args.model,
            "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        }
        if pid == args.featured:
            paper["featured"] = True
        reviewer = a.get("reviewed_by") or args.reviewed_by
        if reviewer:
            paper["reviewed_by"] = reviewer
        note = {k: v for k, v in (a.get("editor_note") or {}).items() if k in LANGS and v}
        if note:
            paper["editor_note"] = note
        (PAPERS / f"{pid}.json").write_text(json.dumps(paper, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"wrote data/papers/{pid}.json")


if __name__ == "__main__":
    main()
