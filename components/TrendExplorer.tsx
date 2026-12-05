"use client";
import { useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/types";
import { formatDate } from "@/lib/i18n";

export interface TrendItem {
  date: string;
  kind: "r" | "s"; // research hotspot | social event
  themes: string[];
  text: string; // lowercased titles + summaries in all languages, for keyword search
}

export interface TrendLabels {
  title: string;
  note: string;
  all: string;
  keyword: string;
  byDay: string;
  byWeek: string;
  cumulative: string;
  research: string;
  society: string;
  lag: string;
  lagNeed: string;
  lagAhead: string; // "{n}" placeholder: research leads society by n periods
  lagBehind: string; // research trails society by n periods
  lagSync: string;
  neglect: string;
  neglectYes: string;
  neglectNo: string;
  share: string;
  day: string;
  week: string;
  noMatch: string;
  kwNote: string;
}

/** Controlled vocabulary for the keyword filter, grouped by theme (see the method page). */
export interface TrendVocab {
  theme: string;
  name: string;
  keywords: { id: string; label: string; terms: string[] }[];
}

/** Latin terms match whole words (so "ev" does not match "every"); CJK terms match as substrings. */
function termMatcher(terms: string[]) {
  const latin = terms.filter((t) => /^[\x00-\x7f]+$/.test(t)).map((t) => t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const cjk = terms.filter((t) => !/^[\x00-\x7f]+$/.test(t)).map((t) => t.toLowerCase());
  const re = latin.length ? new RegExp(`\\b(?:${latin.join("|")})\\b`) : null;
  return (text: string) => (re ? re.test(text) : false) || cjk.some((t) => text.includes(t));
}

const DAY = 86400000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const weekStart = (d: string) => {
  const t = Date.parse(d + "T00:00:00Z");
  const wd = (new Date(t).getUTCDay() + 6) % 7; // Monday = 0
  return iso(t - wd * DAY);
};

/** Pearson correlation of research shifted by `lag` periods against society. */
function corrAtLag(r: number[], s: number[], lag: number) {
  const xs: number[] = [], ys: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const j = i + lag; // positive lag: research later than society
    if (j >= 0 && j < r.length) {
      xs.push(s[i]);
      ys.push(r[j]);
    }
  }
  const n = xs.length;
  if (n < 5) return NaN;
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    dx += (xs[i] - mx) ** 2;
    dy += (ys[i] - my) ** 2;
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : NaN;
}

export default function TrendExplorer({ items, themes, vocab, labels, lang, methodHref, methodLabel }: {
  items: TrendItem[];
  themes: { slug: string; name: string; n: number }[];
  vocab: TrendVocab[];
  labels: L10n;
  lang: Lang;
  methodHref: string;
  methodLabel: string;
}) {
  const [theme, setTheme] = useState<string>("");
  const [kw, setKw] = useState("");
  const [gran, setGran] = useState<"day" | "week">("day");
  const [cum, setCum] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const series = useMemo(() => {
    const terms = kw ? vocab.flatMap((v) => v.keywords).find((k) => k.id === kw)?.terms ?? [] : [];
    const match = terms.length ? termMatcher(terms) : null;
    const hit = items.filter((it) => (!theme || it.themes.includes(theme)) && (!match || match(it.text)));
    const dates = items.map((i) => i.date).sort();
    if (!dates.length) return { keys: [] as string[], r: [] as number[], s: [] as number[], hit };
    const keys: string[] = [];
    if (gran === "day") {
      for (let t = Date.parse(dates[0] + "T00:00:00Z"); t <= Date.parse(dates[dates.length - 1] + "T00:00:00Z"); t += DAY) keys.push(iso(t));
    } else {
      for (let t = Date.parse(weekStart(dates[0]) + "T00:00:00Z"); t <= Date.parse(dates[dates.length - 1] + "T00:00:00Z"); t += 7 * DAY) keys.push(iso(t));
    }
    const idx = new Map(keys.map((k, i) => [k, i]));
    const r = keys.map(() => 0), s = keys.map(() => 0);
    for (const it of hit) {
      const i = idx.get(gran === "day" ? it.date : weekStart(it.date));
      if (i === undefined) continue;
      (it.kind === "r" ? r : s)[i] += 1;
    }
    if (cum) for (let i = 1; i < keys.length; i++) { r[i] += r[i - 1]; s[i] += s[i - 1]; }
    return { keys, r, s, hit };
  }, [items, vocab, theme, kw, gran, cum]);

  // indicators are computed on the per-period (non-cumulative) counts
  const stats = useMemo(() => {
    const per = (arr: number[]) => (cum ? arr.map((v, i) => (i ? v - arr[i - 1] : v)) : arr);
    const r = per(series.r), s = per(series.s);
    const R = r.reduce((a, b) => a + b, 0), S = s.reduce((a, b) => a + b, 0);
    const active = r.filter((v, i) => v + s[i] > 0).length;
    let lag: { k: number; c: number } | null = null;
    if (active >= 8 && R >= 3 && S >= 3) {
      const maxK = Math.min(gran === "day" ? 14 : 6, Math.floor(r.length / 3));
      for (let k = -maxK; k <= maxK; k++) {
        const c = corrAtLag(r, s, k);
        if (!Number.isNaN(c) && (!lag || c > lag.c)) lag = { k, c };
      }
      if (lag && lag.c < 0.2) lag = { k: 0, c: lag.c };
    }
    const share = R + S ? S / (R + S) : 0;
    return { R, S, lag, share, neglected: S >= 3 && share >= 0.75 };
  }, [series, cum, gran]);

  const W = 1040, H = 260, left = 36, right = 16, top = 14, bottom = 30;
  const n = series.keys.length;
  const max = Math.max(1, ...series.r, ...series.s);
  const niceMax = max <= 4 ? max : Math.ceil(max / 4) * 4;
  const ticks = niceMax <= 4 ? Array.from({ length: niceMax + 1 }, (_, i) => i) : [0, niceMax / 4, niceMax / 2, (3 * niceMax) / 4, niceMax];
  const x = (i: number) => (n <= 1 ? left + (W - left - right) / 2 : left + (i / (n - 1)) * (W - left - right));
  const y = (v: number) => top + (1 - v / niceMax) * (H - top - bottom);
  const path = (arr: number[]) => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  const fmt = (d: string) => formatDate(d, lang, { month: "numeric", day: "numeric" });
  const tickEvery = Math.max(1, Math.ceil(n / 8));

  const onMove = (ev: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg || !n) return;
    const rect = svg.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) / rect.width) * W;
    const i = n <= 1 ? 0 : Math.round(((px - left) / (W - left - right)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  const L = labels;
  const lagText = !stats.lag
    ? L.lagNeed
    : stats.lag.k === 0
      ? L.lagSync
      : (stats.lag.k > 0 ? L.lagBehind : L.lagAhead).replace("{n}", `${Math.abs(stats.lag.k)} ${gran === "day" ? L.day : L.week}`);

  return (
    <section className="card viz-card wide viz trend">
      <h2>{L.title}</h2>
      <p className="viz-note">{L.note} {L.kwNote} <a href={methodHref}>{methodLabel} →</a></p>

      <div className="trend-controls">
        <div className="seg" role="group">
          <button className={gran === "day" ? "on" : ""} onClick={() => setGran("day")}>{L.byDay}</button>
          <button className={gran === "week" ? "on" : ""} onClick={() => setGran("week")}>{L.byWeek}</button>
        </div>
        <label className="toggle">
          <input type="checkbox" checked={cum} onChange={(e) => setCum(e.target.checked)} />
          {L.cumulative}
        </label>
        <select className="trend-search" aria-label={L.keyword} value={kw} onChange={(e) => setKw(e.target.value)}>
          <option value="">{L.keyword}</option>
          {vocab.map((v) => (
            <optgroup key={v.theme} label={v.name}>
              {v.keywords.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="filters trend-themes">
        <button className={`chip ${theme === "" ? "on" : ""}`} onClick={() => setTheme("")}>{L.all}</button>
        {themes.map((th) => (
          <button key={th.slug} className={`chip ${theme === th.slug ? "on" : ""}`} onClick={() => setTheme(theme === th.slug ? "" : th.slug)} disabled={th.n === 0} title={String(th.n)}>
            {th.name}
            <span className="chip-n">{th.n}</span>
          </button>
        ))}
      </div>

      <ul className="legend">
        <li><span className="key key-research" />{L.research} · {stats.R}</li>
        <li><span className="key key-society" />{L.society} · {stats.S}</li>
      </ul>

      <div className="trend-plot">
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={L.title} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line className="grid-line" x1={left} x2={W - right} y1={y(t)} y2={y(t)} />
              <text className="axis-label" x={left - 8} y={y(t) + 4} textAnchor="end">{t}</text>
            </g>
          ))}
          <line className="baseline" x1={left} x2={W - right} y1={y(0)} y2={y(0)} />
          {series.keys.map((k, i) =>
            i % tickEvery === 0 || i === n - 1 ? (
              <text key={k} className="axis-label" x={x(i)} y={H - 8} textAnchor="middle">{fmt(k)}</text>
            ) : null,
          )}
          {n > 1 && <path className="line-r" d={path(series.r)} />}
          {n > 1 && <path className="line-s" d={path(series.s)} />}
          {(n <= 1 || n <= 31) &&
            series.keys.map((k, i) => (
              <g key={k}>
                <circle className="dot-r" cx={x(i)} cy={y(series.r[i])} r={4} />
                <circle className="dot-s" cx={x(i)} cy={y(series.s[i])} r={4} />
              </g>
            ))}
          {hover !== null && n > 0 && (
            <g pointerEvents="none">
              <line className="crosshair" x1={x(hover)} x2={x(hover)} y1={top} y2={y(0)} />
              <circle className="dot-r dot-hl" cx={x(hover)} cy={y(series.r[hover])} r={5} />
              <circle className="dot-s dot-hl" cx={x(hover)} cy={y(series.s[hover])} r={5} />
            </g>
          )}
        </svg>
        {hover !== null && n > 0 && (
          <div className="trend-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
            <b>{gran === "week" ? `${fmt(series.keys[hover])} –` : fmt(series.keys[hover])}</b>
            <div><span className="key key-research" />{L.research}: {series.r[hover]}</div>
            <div><span className="key key-society" />{L.society}: {series.s[hover]}</div>
          </div>
        )}
        {series.hit.length === 0 && <div className="trend-empty">{L.noMatch}</div>}
      </div>

      <div className="trend-stats">
        <div>
          <span>{L.lag}</span>
          <b>{lagText}</b>
          {stats.lag && <em>r = {stats.lag.c.toFixed(2)}</em>}
        </div>
        <div>
          <span>{L.share}</span>
          <b>{Math.round(stats.share * 100)}%</b>
          <span className="meter"><i style={{ width: `${stats.share * 100}%` }} /></span>
        </div>
        <div>
          <span>{L.neglect}</span>
          <b className={stats.neglected ? "flag" : ""}>{stats.neglected ? L.neglectYes : L.neglectNo}</b>
        </div>
      </div>
    </section>
  );
}

type L10n = TrendLabels;
