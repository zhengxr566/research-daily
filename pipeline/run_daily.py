"""Daily pipeline: collect → filter/dedupe → AI analysis → translate → write data/papers/*.json

Usage:
    python pipeline/run_daily.py                 # today's digest
    python pipeline/run_daily.py --date 2026-12-03
    python pipeline/run_daily.py --dry-run       # fetch + rank only, no LLM calls, no writes
    python pipeline/run_daily.py --topics urban-planning --max 5

The website is rebuilt from the JSON files, so a scheduled run (GitHub Actions) that commits
new files is all that's needed for fully unattended daily publishing.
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
from sources import enrich_crossref, enrich_semantic_scholar, fetch_arxiv, fetch_crossref, fetch_openalex  # noqa: E402
from select_papers import MIN_RELEVANCE, all_keys, dedupe, paper_id, relevance, score  # noqa: E402
import journals  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PAPERS = DATA / "papers"


def load_config() -> dict:
    cfg = json.loads((DATA / "topics.json").read_text(encoding="utf-8"))
    # the controlled vocabulary (English terms) is part of every topic's relevance check,
    # so papers and news are filtered by the same keyword list
    themes_file = DATA / "themes.json"
    if themes_file.exists():
        vocab = [term for th in json.loads(themes_file.read_text(encoding="utf-8")) for kw in th.get("keywords", []) for term in kw["en"]]
        for t in cfg["topics"]:
            t["keywords"] = list(dict.fromkeys([*t["keywords"], *vocab]))
    return cfg


def seen_keys() -> set[str]:
    keys: set[str] = set()
    for f in PAPERS.glob("*.json"):
        p = json.loads(f.read_text(encoding="utf-8"))
        keys |= all_keys({"title": p["title"], "doi": p.get("doi"), "source_ids": p.get("source_ids", {})})
    return keys


OPENALEX_EXHAUSTED = False


def _mark_openalex_exhausted() -> None:
    global OPENALEX_EXHAUSTED
    OPENALEX_EXHAUSTED = True


def collect(topic: dict, since: date, until: date, n: int) -> list[dict]:
    cands: list[dict] = []
    for q in topic.get("openalex_queries", []):
        if OPENALEX_EXHAUSTED:
            break
        try:
            got = fetch_openalex(q, since, until, per_page=min(n, 50))
            print(f"  OpenAlex '{q}': {len(got)}")
            cands += got
        except Exception as e:  # one failing source must not stop the day
            print(f"  ! OpenAlex '{q}' failed: {e}")
            if "429" in str(e):
                print("  ! OpenAlex daily quota used up - skipping OpenAlex for the rest of this run (set OPENALEX_API_KEY)")
                _mark_openalex_exhausted()
    # Crossref: core-journal ISSNs (high precision) + free-text queries (broader)
    cr_jobs = ([("journals", None, topic["crossref_issns"])] if topic.get("crossref_issns") else []) + [(q, q, None) for q in topic.get("crossref_queries", [])]
    for label, q, issns in cr_jobs:
        try:
            got = fetch_crossref(q, since, until, rows=min(n, 80) if issns else min(n, 40), issns=issns)
            if issns:
                for c in got:
                    c["core_journal"] = True  # ranked higher in select_papers.score
            print(f"  Crossref '{label}': {len(got)}")
            cands += got
        except Exception as e:
            print(f"  ! Crossref '{label}' failed: {e}")
    if topic.get("arxiv_query"):
        try:
            got = fetch_arxiv(topic["arxiv_query"], since, max_results=n)
            print(f"  arXiv: {len(got)}")
            cands += got
        except Exception as e:
            print(f"  ! arXiv failed: {e}")
    for c in cands:
        c["_topics"] = {topic["slug"]}
    return cands


def main() -> None:
    # Windows consoles default to cp932/gbk; never crash on a check mark or CJK title
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8", errors="replace")
        except AttributeError:
            pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=datetime.now(timezone.utc).date().isoformat())
    ap.add_argument("--topics", nargs="*", help="topic slugs (default: all)")
    ap.add_argument("--max", type=int, help="override max papers per day")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--export", metavar="PATH", help="write ranked candidates to PATH instead of calling the API")
    args = ap.parse_args()

    cfg = load_config()
    s = cfg["settings"]
    digest_date = date.fromisoformat(args.date)
    since = digest_date - timedelta(days=s["lookback_days"])
    topics = [t for t in cfg["topics"] if not args.topics or t["slug"] in args.topics]
    slugs = [t["slug"] for t in cfg["topics"]]
    max_day = args.max or s["max_per_day"]

    # ① collect
    raw: list[dict] = []
    for t in topics:
        print(f"[collect] {t['slug']}")
        raw += collect(t, since, digest_date, s["candidates_per_source"])

    # ② filter + dedupe (against today's batch and everything already published)
    PAPERS.mkdir(parents=True, exist_ok=True)
    cands = dedupe(raw, seen_keys())
    print(f"[select] {len(raw)} raw → {len(cands)} new unique")

    # journal impact for every on-topic candidate (cached; refreshed from OpenAlex when possible)
    relevant = [c for c in cands if any(relevance(c, t["keywords"]) >= MIN_RELEVANCE for t in topics if t["slug"] in c["_topics"])]
    jcache = journals.refresh({i for c in relevant for i in c.get("issns", [])}, journals.load())
    for c in relevant:
        c["journal_impact"], c["journal_h_index"] = journals.lookup(c, jcache)

    # ③ per topic: the top N by journal impact (ties and unknown-impact journals ordered by
    # relevance score); a few extras are kept because the LLM may reject some as off-topic
    per_topic = s["max_per_topic"]
    rank_by_impact = s.get("rank_by", "journal_impact") == "journal_impact"
    picked: list[dict] = []
    for t in topics:
        pool = [c for c in relevant if t["slug"] in c["_topics"] and c not in picked and relevance(c, t["keywords"]) >= MIN_RELEVANCE]
        if rank_by_impact:
            pool.sort(key=lambda c: (c["journal_impact"] is not None, c["journal_impact"] or 0, score(c, t["keywords"])), reverse=True)
        else:
            pool.sort(key=lambda c: score(c, t["keywords"]), reverse=True)
        chosen = pool[: per_topic + s.get("spare_per_topic", 4)]
        for k, c in enumerate(chosen):
            c["pool"] = len(pool)  # on-topic candidates before the cap, recorded as coverage
            c["_pick_topic"] = t["slug"]
            c["_spare"] = k >= per_topic  # only used if a top pick is rejected
        picked += chosen
        print(f"[rank] {t['slug']}: {len(pool)} on-topic, keeping top {min(len(pool), per_topic)} (+spares)")
        for k, c in enumerate(chosen):
            imp = f"{c['journal_impact']:.1f}" if c["journal_impact"] is not None else "  ? "
            print(f"  {'✓' if k < per_topic else '·'} [{imp}] {(c.get('venue') or '')[:28]:28} | {c['title'][:70]}")

    if args.dry_run:
        print("[dry-run] stopping before AI analysis")
        return

    if args.export:
        # manual mode: dump candidates so the analysis can be written outside the API
        # (e.g. in a Claude Code session), then load them with import_manual.py
        out = []
        for c in picked:
            enrich_crossref(c)
            enrich_semantic_scholar(c)
            out.append({**{k: v for k, v in c.items() if k != "_topics"}, "_topics": sorted(c["_topics"]), "id": paper_id(c), "digest_date": digest_date.isoformat()})
        Path(args.export).write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"[export] {len(out)} candidates → {args.export}")
        return

    from analyze import MODEL, analyze, translate  # imported late so --dry-run needs no API key

    written = []
    for i, c in enumerate(picked):
        enrich_crossref(c)
        enrich_semantic_scholar(c)
        print(f"[analyze {i + 1}/{len(picked)}] {c['title'][:70]}")
        try:
            res = analyze(c, slugs)
            if res["relevance"] < 3 or not res["topics"]:
                print(f"  - off-topic (relevance {res['relevance']}), skipped")
                continue
            pick = c["_pick_topic"]
            if pick not in res["topics"]:
                print(f"  - not judged part of {pick}, skipped")
                continue
            if len(written) >= max_day or sum(p["_pick_topic"] == pick for p in written) >= per_topic:
                print("  - quota reached, skipped")
                continue
            tr = translate(res["en"])
        except Exception as e:
            print(f"  ! skipped: {e}")
            continue
        pid = paper_id(c)
        paper = {
            "id": pid,
            "title": c["title"],
            "authors": c["authors"],
            "venue": c.get("venue"),
            "published": c.get("published") or digest_date.isoformat(),
            "doi": c.get("doi"),
            "url": c.get("url"),
            "pdf_url": c.get("pdf_url"),
            "source": c["source"],
            "source_ids": c.get("source_ids", {}),
            "topics": res["topics"] or sorted(c["_topics"]),
            "digest_date": digest_date.isoformat(),
            "citations": c.get("citations"),
            "open_access": c.get("open_access"),
            "journal_impact": c.get("journal_impact"),
            "journal_h_index": c.get("journal_h_index"),
            "abstract_source": c["abstract"],  # kept for auditing the summary against its source
            "analysis": {"en": res["en"], **tr},
            "model": MODEL,
            "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "_pick_topic": pick,
        }
        written.append(paper)

    if written:
        # feature the paper from the highest-impact journal in the primary topic
        primary = next((t for t in cfg["topics"] if t.get("primary")), cfg["topics"][0])
        best = max(written, key=lambda p: (primary["slug"] in p["topics"], p["journal_impact"] or 0))
        best["featured"] = True
    for p in written:
        p.pop("_pick_topic", None)
        (PAPERS / f"{p['id']}.json").write_text(json.dumps(p, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[done] wrote {len(written)} papers for {digest_date}")


if __name__ == "__main__":
    main()
