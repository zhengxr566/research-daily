"""Mark an already-published paper as checked by a human editor, optionally with a note.

    python pipeline/mark_reviewed.py <paper id> --by "Name" [--note-en "..."] [--note-zh "..."] [--note-zh-hant "..."] [--note-ja "..."]
    python pipeline/mark_reviewed.py <paper id> --clear       # remove the mark again

Only use this after reading the original paper and correcting the analysis where needed.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["en", "zh", "zh-hant", "ja"]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("id")
    ap.add_argument("--by")
    ap.add_argument("--clear", action="store_true")
    for lang in LANGS:
        ap.add_argument(f"--note-{lang}", dest=f"note_{lang.replace('-', '_')}")
    args = ap.parse_args()

    f = ROOT / "data" / "papers" / f"{args.id}.json"
    if not f.exists():
        sys.exit(f"no such paper: {f}")
    paper = json.loads(f.read_text(encoding="utf-8"))
    if args.clear:
        paper.pop("reviewed_by", None)
        paper.pop("editor_note", None)
    else:
        if not args.by:
            sys.exit("--by NAME is required")
        paper["reviewed_by"] = args.by
        note = dict(paper.get("editor_note") or {})
        for lang in LANGS:
            v = getattr(args, f"note_{lang.replace('-', '_')}")
            if v:
                note[lang] = v
        if note:
            paper["editor_note"] = note
    f.write_text(json.dumps(paper, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"updated {f.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
