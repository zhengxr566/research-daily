"""Fetch the day's news on cities, transport and landscape from Google News RSS (free, no key).

    python pipeline/news.py                    # last 24 hours
    python pipeline/news.py --date 2026-12-05 --out work/news-2026-12-05.json

Searches in English (global), Chinese (China) and Japanese (Japan). Output is a de-duplicated
list of {title, source, url, published, lang, query} for a human (or Claude in a session) to pick
3-5 events from and write original summaries. Only public search terms are sent.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

EDITIONS = {
    "en": "hl=en-US&gl=US&ceid=US:en",
    "zh": "hl=zh-CN&gl=CN&ceid=CN:zh-Hans",
    "ja": "hl=ja&gl=JP&ceid=JP:ja",
}

QUERIES = {
    "en": [
        "urban planning", "city housing policy", "public transit", "railway OR metro line opening",
        "traffic safety OR road deaths", "congestion pricing", "electric vehicles city", "cycling infrastructure",
        "urban flooding", "heatwave city", "urban park OR green space", "landscape architecture",
    ],
    "zh": [
        "城市更新", "城市规划", "地铁 开通", "公共交通", "交通安全", "城市内涝", "高温 城市",
        "公园 绿地", "新能源汽车 城市", "住房 政策",
    ],
    "ja": [
        "都市計画", "再開発", "鉄道 新線", "公共交通", "交通事故", "ライドシェア", "豪雨 浸水",
        "猛暑 都市", "公園 緑地", "空き家",
    ],
}

UA = "ResearchDaily-news/1.0"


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
        # Google appends " - Source" to titles
        if source and title.endswith(" - " + source):
            title = title[: -len(source) - 3].strip()
        pub = it.findtext("pubDate")
        try:
            published = parsedate_to_datetime(pub).astimezone(timezone.utc).date().isoformat() if pub else ""
        except (TypeError, ValueError):
            published = ""
        out.append({"title": title, "source": source, "url": (it.findtext("link") or "").strip(), "published": published, "lang": lang, "query": q})
    return out


def norm(t: str) -> str:
    return re.sub(r"\W+", "", t.lower())[:40]


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=date.today().isoformat())
    ap.add_argument("--out")
    ap.add_argument("--per-query", type=int, default=8)
    args = ap.parse_args()

    seen, items = set(), []
    for lang, qs in QUERIES.items():
        for q in qs:
            try:
                got = fetch(lang, q)
            except Exception as e:  # network hiccups should not stop the run
                print(f"  ! {lang} '{q}': {e}")
                continue
            n = 0
            for x in got:
                k = norm(x["title"])
                if not x["title"] or k in seen:
                    continue
                seen.add(k)
                items.append(x)
                n += 1
                if n >= args.per_query:
                    break
            print(f"  {lang} {q}: {n}")
            time.sleep(0.5)

    out = Path(args.out or ROOT / "work" / f"news-{args.date}.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(items)} news items -> {out}")


if __name__ == "__main__":
    main()
