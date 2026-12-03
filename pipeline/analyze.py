"""Steps ③ + ④ — AI analysis (once, in English) and translation into zh / zh-Hant / ja.

One core analysis per paper, then a faithful translation of that analysis — so all four
language versions say exactly the same thing.
"""
from __future__ import annotations

import json
import os

import anthropic

MODEL = os.getenv("RD_MODEL", "claude-opus-5-5")
client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY (or an `ant auth login` profile)

TARGET_LANGS = {
    "zh": "Simplified Chinese (简体中文, mainland academic register)",
    "zh-hant": "Traditional Chinese (繁體中文, Taiwan academic register and terminology)",
    "ja": "Japanese (日本語, academic である-style)",
}

_str = {"type": "string"}
_list = {"type": "array", "items": {"type": "string"}}
ANALYSIS_SCHEMA = {
    "type": "object",
    "properties": {
        "title": _str,
        "tldr": _str,
        "background": _str,
        "objective": _str,
        "methodology": _str,
        "findings": _list,
        "contributions": _list,
        "limitations": _list,
        "commentary": _str,
        "keywords": _list,
    },
    "required": ["title", "tldr", "background", "objective", "methodology", "findings", "contributions", "limitations", "commentary", "keywords"],
    "additionalProperties": False,
}
ANALYSIS_EN_SCHEMA = {
    "type": "object",
    "properties": {**ANALYSIS_SCHEMA["properties"], "topics": _list, "relevance": {"type": "integer"}},
    "required": ANALYSIS_SCHEMA["required"] + ["topics", "relevance"],
    "additionalProperties": False,
}
TRANSLATION_SCHEMA = {
    "type": "object",
    "properties": {lang: ANALYSIS_SCHEMA for lang in TARGET_LANGS},
    "required": list(TARGET_LANGS),
    "additionalProperties": False,
}

ANALYST_SYSTEM = """You are the editor of Research Daily, a multilingual digest that explains new academic papers to researchers and practitioners.

You receive a paper's metadata and abstract. Write a structured analysis that a busy researcher can trust.

Accuracy rules — these matter more than anything else:
- Use only what the title, abstract and metadata support. Never invent sample sizes, datasets, numbers, locations or results that are not stated.
- When the abstract does not say something (for example the exact data or method details), say so plainly ("The abstract does not specify…") rather than guessing.
- Limitations: list ones that are stated, or that follow directly from the described design (e.g. single-city case study, cross-sectional data). Mark inferred ones with "Likely:" so readers can tell them apart.
- Commentary: 2–4 sentences of your own perspective — why this matters, how it relates to the field, who should read it. This is the one place for opinion; keep it measured and label nothing as fact that is not in the source.

Style: clear, neutral, plain English; no hype words ("groundbreaking", "revolutionary"). `title` is the original title (lightly cleaned of formatting). `tldr` is one sentence (≤ 35 words). Background / objective / methodology are 2–4 sentences each. Findings, contributions: 2–5 bullets each; limitations: 1–4 bullets. `keywords`: 4–7 short terms. `topics`: choose 1–2 slugs from the allowed list that genuinely fit (empty list if none does). `relevance`: 1–5, how central the paper is to the chosen topics as a reader of that topic would judge it (1 = only mentions the topic in passing, e.g. a medical study that uses "neighborhood" as a covariate; 5 = core contribution to the field)."""

TRANSLATOR_SYSTEM = """You are a professional academic translator for Research Daily.
Translate the given English analysis JSON into each requested language.

- Translate faithfully: same facts, same structure, same number of bullets, no additions or omissions.
- `title`: translate the paper title naturally for that language's academic readers.
- Use the established discipline terminology of each language (e.g. green infrastructure → 绿色基础设施 / 綠色基礎設施 / グリーンインフラ). Keep model names, dataset names, software and acronyms (LLM, GIS, OD) as in English.
- Traditional Chinese must use Taiwan-standard characters and vocabulary, not a character-by-character conversion of Simplified Chinese.
- Keep "Likely:" markers translated (可能：/ 可能：/ 推測：)."""


def _call(system: str, user: str, schema: dict, effort: str, max_tokens: int = 16000) -> dict:
    msg = client.beta.messages.create(
        model=MODEL,
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
        output_config={"effort": effort, "format": {"type": "json_schema", "schema": schema}},
        # on a safety-classifier decline, the API re-runs the request on a fallback model
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
    )
    if msg.stop_reason == "refusal":
        raise RuntimeError("model declined this paper")
    if msg.stop_reason == "max_tokens":
        raise RuntimeError("response truncated (max_tokens)")
    # if a fallback happened, only the text after the last switch point belongs to the final answer
    blocks = list(msg.content)
    last_fb = max((i for i, b in enumerate(blocks) if b.type == "fallback"), default=-1)
    text = "".join(b.text for b in blocks[last_fb + 1:] if b.type == "text")
    return json.loads(text)


def analyze(c: dict, topic_slugs: list[str]) -> dict:
    """Return {"en": {...}, "topics": [...]} for one candidate."""
    user = json.dumps(
        {
            "allowed_topics": topic_slugs,
            "title": c["title"],
            "authors": c["authors"][:12],
            "venue": c.get("venue"),
            "published": c.get("published"),
            "doi": c.get("doi"),
            "source_concepts": c.get("concepts", []),
            "abstract": c["abstract"],
        },
        ensure_ascii=False,
        indent=1,
    )
    out = _call(ANALYST_SYSTEM, f"Analyse this paper:\n\n{user}", ANALYSIS_EN_SCHEMA, effort="high")
    topics = [t for t in out.pop("topics", []) if t in topic_slugs]
    rel = int(out.pop("relevance", 0))
    return {"en": out, "topics": topics, "relevance": rel}


def translate(en: dict) -> dict:
    langs = "\n".join(f"- {k}: {v}" for k, v in TARGET_LANGS.items())
    user = f"Target languages (JSON keys):\n{langs}\n\nEnglish analysis:\n{json.dumps(en, ensure_ascii=False, indent=1)}"
    return _call(TRANSLATOR_SYSTEM, user, TRANSLATION_SCHEMA, effort="low", max_tokens=16000)


# ---------------------------------------------------------------- weekly review
REVIEW_SCHEMA = {
    "type": "object",
    "properties": {
        "headline": _str,
        "overview": _str,
        "trends": {
            "type": "array",
            "items": {"type": "object", "properties": {"title": _str, "body": _str}, "required": ["title", "body"], "additionalProperties": False},
        },
        "outlook": _str,
    },
    "required": ["headline", "overview", "trends", "outlook"],
    "additionalProperties": False,
}

WEEKLY_SYSTEM = """You are the editor of Research Daily. Given the analyses of this week's papers, write a weekly research-trend review.
- headline: a specific, informative headline (not clickbait).
- overview: one paragraph (4–6 sentences) on what this week's papers collectively show.
- trends: 3–5 trends; each body cites the relevant papers by their short title in brackets, and stays strictly within what the analyses say.
- outlook: 2–3 sentences on open questions or what to watch.
Be honest about thin evidence: a handful of papers is a signal, not a field-wide shift."""


def weekly_review(papers: list[dict]) -> dict:
    items = [{"title": p["title"], "topics": p["topics"], "tldr": p["analysis"]["en"]["tldr"], "findings": p["analysis"]["en"]["findings"]} for p in papers]
    en = _call(WEEKLY_SYSTEM, json.dumps(items, ensure_ascii=False, indent=1), REVIEW_SCHEMA, effort="high")
    schema = {"type": "object", "properties": {k: REVIEW_SCHEMA for k in TARGET_LANGS}, "required": list(TARGET_LANGS), "additionalProperties": False}
    langs = "\n".join(f"- {k}: {v}" for k, v in TARGET_LANGS.items())
    tr = _call(TRANSLATOR_SYSTEM, f"Target languages (JSON keys):\n{langs}\n\nEnglish review:\n{json.dumps(en, ensure_ascii=False, indent=1)}", schema, effort="low", max_tokens=16000)
    return {"en": en, **tr}
