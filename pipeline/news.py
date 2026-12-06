"""Fetch the day's news for the controlled keyword vocabulary (data/themes.json) from Google News RSS.

    python pipeline/news.py --date 2026-12-05            # -> work/news-2026-12-05.json

For every keyword in every theme, the first search term in English (global edition), Chinese
(China edition) and Japanese (Japan edition) is searched for the last 24 hours. Results are
de-duplicated and grouped into stories (near-identical headlines in the same language); a story's
"outlets" is the number of distinct news sources reporting it. The output also records coverage:
queries run, items returned and stories per theme, so it is clear what was and was not searched.
Only public search terms are sent; no user data.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EDITIONS = {
    "en": "hl=en-US&gl=US&ceid=US:en",
    "zh": "hl=zh-CN&gl=CN&ceid=CN:zh-Hans",
    "ja": "hl=ja&gl=JP&ceid=JP:ja",
}
UA = "ResearchDaily-news/1.0"
STOP = set("the a an of to in on for and or with at by from as is are be after new over into its it this that his her their says say will has have more than up out about".split())


def fetch(lang: str, q: str) -> list[dict]:
    url = f"https://news.google.com/rss/search?q={urllib.parse.quote(q + ' when:1d')}&{EDITIONS[lang]}"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=20) as r:
        root = ET.fromstring(r.read())
    out = []
    for it in root.iter("item"):
        title = (it.findtext("title") or "").strip()
        src = it.find("source")
        source = (src.text or "").strip() if src is not None else ""
        if source and title.endswith(" - " + source):
            title = title[: -len(source) - 3].strip()
        pub = it.findtext("pubDate")
        try:
            published = parsedate_to_datetime(pub).astimezone(timezone.utc).date().isoformat() if pub else ""
        except (TypeError, ValueError):
            published = ""
        out.append({"title": title, "source": source, "url": (it.findtext("link") or "").strip(), "published": published})
    return out


def tokens(title: str, lang: str) -> set[str]:
    """English: content words. Chinese/Japanese: character bigrams."""
    if lang == "en":
        return {w for w in re.findall(r"[a-z0-9']+", title.lower()) if len(w) > 2 and w not in STOP}
    t = re.sub(r"\W+", "", title.lower())
    return {t[i : i + 2] for i in range(len(t) - 1)} or {t}


def same_story(a: set[str], b: set[str], lang: str) -> bool:
    """Headline similarity against the story's first headline (Jaccard, or overlap for a shorter headline)."""
    inter = len(a & b)
    if not inter:
        return False
    j, o = inter / len(a | b), inter / min(len(a), len(b))
    if lang == "en":
        return j >= 0.4 or (o >= 0.7 and inter >= 4)
    return j >= 0.35 or (o >= 0.6 and inter >= 6)


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=date.today().isoformat())
    ap.add_argument("--out")
    ap.add_argument("--per-query", type=int, default=10)
    ap.add_argument("--reuse", action="store_true", help="re-group stories from the items already in the output file")
    args = ap.parse_args()
    out = Path(args.out or ROOT / "work" / f"news-{args.date}.json")

    themes = json.loads((ROOT / "data" / "themes.json").read_text(encoding="utf-8"))
    items: list[dict] = []
    seen_url: set[str] = set()
    queries = 0
    failed: list[str] = []
    if args.reuse:
        prev = json.loads(out.read_text(encoding="utf-8"))
        items, queries, failed = prev["items"], prev["coverage"]["queries"], prev["coverage"]["failed"]
    for th in [] if args.reuse else themes:
        for kw in th["keywords"]:
            for lang in EDITIONS:
                q = kw[lang][0]
                queries += 1
                try:
                    for attempt in range(3):  # back off on rate limits (HTTP 429)
                        try:
                            got = fetch(lang, q)[: args.per_query]
                            break
                        except urllib.error.HTTPError as e:
                            if e.code != 429 or attempt == 2:
                                raise
                            time.sleep(10 * (attempt + 1))
                except Exception as e:  # network hiccups should not stop the run
                    failed.append(f"{lang}:{q}")
                    print(f"  ! {lang} '{q}': {e}")
                    continue
                for x in got:
                    if not x["title"] or x["url"] in seen_url:
                        continue
                    seen_url.add(x["url"])
                    items.append({**x, "lang": lang, "theme": th["slug"], "keyword": kw["id"], "query": q})
                time.sleep(0.4)
        print(f"  {th['slug']}: {sum(1 for i in items if i['theme'] == th['slug'])} items")

    # group headlines about the same story (same language); compared with each story's first headline
    stories: list[dict] = []
    for it in items:
        tk = tokens(it["title"], it["lang"])
        for st in stories:
            if st["lang"] == it["lang"] and same_story(tk, st["_rep"], it["lang"]):
                st["items"].append(it)
                st["themes"].add(it["theme"])
                break
        else:
            stories.append({"lang": it["lang"], "_rep": tk, "items": [it], "themes": {it["theme"]}})
    out_stories = []
    for st in stories:
        srcs = sorted({i["source"] for i in st["items"] if i["source"]})
        first = st["items"][0]
        out_stories.append({
            "title": first["title"], "lang": st["lang"], "themes": sorted(st["themes"]),
            "keywords": sorted({i["keyword"] for i in st["items"]}),
            "outlets": len(srcs), "sources": srcs, "url": first["url"],
            "published": max(i["published"] for i in st["items"]),
        })
    out_stories.sort(key=lambda s: (-s["outlets"], s["lang"]))

    coverage = {
        "date": args.date, "queries": queries, "failed": failed, "items": len(items), "stories": len(out_stories),
        "multi_outlet_stories": sum(1 for s in out_stories if s["outlets"] >= 2),
        "by_theme": {th["slug"]: {
            "items": sum(1 for i in items if i["theme"] == th["slug"]),
            "stories": sum(1 for s in out_stories if th["slug"] in s["themes"]),
        } for th in themes},
        "by_lang": {l: sum(1 for i in items if i["lang"] == l) for l in EDITIONS},
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"coverage": coverage, "stories": out_stories, "items": items}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{queries} queries, {len(items)} items, {len(out_stories)} stories ({coverage['multi_outlet_stories']} with 2+ outlets) -> {out}")
    print("\nTop stories by number of outlets:")
    for s in out_stories[:25]:
        print(f"  [{s['outlets']}] {s['lang']} {','.join(s['themes'])} | {s['title'][:90]}")


if __name__ == "__main__":
    main()
