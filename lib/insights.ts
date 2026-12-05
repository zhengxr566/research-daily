import type { Lang, Region } from "./types";
import { analysisFor, getAllPapers, getDailyReports, getThemes } from "./data";

export interface ThemeRow { slug: string; name: string; research: number; society: number }
export interface DayRow { date: string; research: number; society: number; papers: number }
export interface CountRow { key: string; label: string; n: number }
export interface LinkDay {
  date: string;
  hotspots: { id: string; label: string }[];
  events: { id: string; label: string; region: Region }[];
  links: [string, string][];
}

/** Aggregates of everything collected so far, for the insights page. */
export function getInsights(lang: Lang, regionLabel: Record<string, string>) {
  const reports = [...getDailyReports()].sort((a, b) => a.date.localeCompare(b.date));
  const themes = getThemes();
  const tx = (x: Partial<Record<Lang, string>>) => x[lang] ?? x.en ?? "";

  const themeRows: ThemeRow[] = themes.map((th) => ({
    slug: th.slug,
    name: th.name[lang],
    research: reports.reduce((n, r) => n + r.hotspots.filter((h) => h.themes?.includes(th.slug)).length, 0),
    society: reports.reduce((n, r) => n + r.events.filter((e) => e.themes?.includes(th.slug)).length, 0),
  }));
  themeRows.sort((a, b) => b.research + b.society - (a.research + a.society) || a.name.localeCompare(b.name));

  const paperIds = new Set(reports.flatMap((r) => r.hotspots.flatMap((h) => h.paper_ids)));
  const papers = getAllPapers().filter((p) => paperIds.has(p.id) || reports.some((r) => r.date === p.digest_date));

  const days: DayRow[] = reports.map((r) => ({
    date: r.date,
    research: r.hotspots.length,
    society: r.events.length,
    papers: papers.filter((p) => p.digest_date === r.date).length,
  }));

  const regionCount = new Map<string, number>();
  for (const r of reports) for (const e of r.events) regionCount.set(e.region, (regionCount.get(e.region) ?? 0) + 1);
  const regions: CountRow[] = [...regionCount].map(([key, n]) => ({ key, label: regionLabel[key] ?? key, n })).sort((a, b) => b.n - a.n);

  const kw = new Map<string, { label: string; n: number }>();
  for (const p of papers) {
    for (const k of analysisFor(p, lang)?.keywords ?? []) {
      const key = k.trim().toLowerCase();
      const cur = kw.get(key);
      if (cur) cur.n += 1;
      else kw.set(key, { label: k.trim(), n: 1 });
    }
  }
  const keywords: CountRow[] = [...kw].map(([key, v]) => ({ key, label: v.label, n: v.n })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, 12);

  const last = reports[reports.length - 1];
  const linkDay: LinkDay | null = last
    ? {
        date: last.date,
        hotspots: last.hotspots.map((h) => ({ id: h.id, label: tx(h.title) })),
        events: last.events.map((e) => ({ id: e.id, label: tx(e.title), region: e.region })),
        links: last.events.flatMap((e) => e.hotspot_ids.map((hid) => [hid, e.id] as [string, string])),
      }
    : null;

  return {
    totals: {
      days: reports.length,
      research: days.reduce((n, d) => n + d.research, 0),
      society: days.reduce((n, d) => n + d.society, 0),
      papers: papers.length,
    },
    themeRows,
    days,
    regions,
    keywords,
    linkDay,
  };
}
