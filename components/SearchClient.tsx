"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { IndexEntry } from "@/lib/data";

type TopicLite = { slug: string; name: string };
type Labels = { placeholder: string; results: string; allTopics: string; addKeyword: string; matching: string; intro: string };

const KW_KEY = "rd-keywords";

export function useIndex(lang: string) {
  const [idx, setIdx] = useState<IndexEntry[] | null>(null);
  useEffect(() => {
    fetch(`/${lang}/search-index.json`).then((r) => r.json()).then(setIdx).catch(() => setIdx([]));
  }, [lang]);
  return idx;
}

function haystack(e: IndexEntry) {
  return [e.t, e.tt, e.s, e.k.join(" "), e.a.join(" "), e.v ?? ""].join(" ").toLowerCase();
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function Highlight({ text, terms }: { text: string; terms: string[] }) {
  const ts = terms.filter(Boolean);
  if (!ts.length) return <>{text}</>;
  const re = new RegExp(`(${ts.map(escapeRe).join("|")})`, "gi");
  return <>{text.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</>;
}

function Row({ e, lang, terms, topics }: { e: IndexEntry; lang: string; terms: string[]; topics: TopicLite[] }) {
  return (
    <Link className="list-row" href={`/${lang}/paper/${e.id}/`} style={{ display: "block" }}>
      <div className="meta">
        {e.d} · {e.tp.map((s) => topics.find((x) => x.slug === s)?.name ?? s).join(" · ")}
        {e.v ? ` · ${e.v}` : ""}
      </div>
      <div className="title" style={{ fontFamily: "var(--serif)", fontSize: "1.1rem", fontWeight: 600 }}>
        <Highlight text={e.tt} terms={terms} />
      </div>
      {e.tt !== e.t && <div className="orig-title" style={{ margin: 0 }}><Highlight text={e.t} terms={terms} /></div>}
      <div className="meta" style={{ marginTop: 4 }}><Highlight text={e.s} terms={terms} /></div>
    </Link>
  );
}

export function SearchClient({ lang, topics, labels }: { lang: string; topics: TopicLite[]; labels: Labels }) {
  const idx = useIndex(lang);
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string | null>(null);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("q");
    if (p) setQ(p);
  }, []);

  const terms = useMemo(() => q.toLowerCase().split(/\s+/).filter(Boolean), [q]);
  const results = useMemo(() => {
    if (!idx) return [];
    return idx.filter((e) => (!topic || e.tp.includes(topic)) && terms.every((t) => haystack(e).includes(t)));
  }, [idx, terms, topic]);

  return (
    <>
      <input className="search-box" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.placeholder} aria-label={labels.placeholder} />
      <div className="filters">
        <button className={`chip ${!topic ? "on" : ""}`} onClick={() => setTopic(null)}>{labels.allTopics}</button>
        {topics.map((tp) => (
          <button key={tp.slug} className={`chip ${topic === tp.slug ? "on" : ""}`} onClick={() => setTopic(tp.slug)}>{tp.name}</button>
        ))}
      </div>
      <div className="meta">{idx ? `${results.length} ${labels.results}` : "…"}</div>
      {results.slice(0, 200).map((e) => <Row key={e.id} e={e} lang={lang} terms={terms} topics={topics} />)}
    </>
  );
}

export function KeywordClient({ lang, topics, labels }: { lang: string; topics: TopicLite[]; labels: Labels }) {
  const idx = useIndex(lang);
  const [kws, setKws] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    try { setKws(JSON.parse(localStorage.getItem(KW_KEY) || "[]")); } catch {}
  }, []);
  const save = (next: string[]) => {
    setKws(next);
    try { localStorage.setItem(KW_KEY, JSON.stringify(next)); } catch {}
  };

  const terms = kws.map((k) => k.toLowerCase());
  const matches = useMemo(() => (idx ?? []).filter((e) => terms.some((t) => haystack(e).includes(t))), [idx, terms.join("|")]);

  return (
    <>
      <p className="lead" style={{ fontSize: "1rem" }}>{labels.intro}</p>
      <form className="kw-form" style={{ marginTop: 20 }} onSubmit={(e) => {
        e.preventDefault();
        const v = draft.trim();
        if (v && !kws.includes(v)) save([...kws, v]);
        setDraft("");
      }}>
        <input className="search-box" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. green space, LLM, walkability" />
        <button className="btn" type="submit">{labels.addKeyword}</button>
      </form>
      <div className="filters">
        {kws.map((k) => (
          <button key={k} className="chip on" onClick={() => save(kws.filter((x) => x !== k))} title="Remove">{k}<span className="x">×</span></button>
        ))}
      </div>
      {kws.length > 0 && <div className="section-label">{labels.matching} · {matches.length}</div>}
      {matches.map((e) => <Row key={e.id} e={e} lang={lang} terms={terms} topics={topics} />)}
    </>
  );
}
