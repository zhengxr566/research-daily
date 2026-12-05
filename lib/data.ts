import fs from "node:fs";
import path from "node:path";
import type { Analysis, DailyReport, Lang, Paper, PeriodKind, PeriodReview, Topic } from "./types";

const DATA = path.join(process.cwd(), "data");

let paperCache: Paper[] | null = null;

export function getAllPapers(): Paper[] {
  if (paperCache) return paperCache;
  const dir = path.join(DATA, "papers");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".json")) : [];
  paperCache = files
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as Paper)
    .sort(
      (a, b) =>
        b.digest_date.localeCompare(a.digest_date) ||
        Number(!!b.featured) - Number(!!a.featured) ||
        (b.journal_impact ?? -1) - (a.journal_impact ?? -1) || // within a day: higher-impact journals first
        b.published.localeCompare(a.published)
    );
  return paperCache;
}

export function getPaper(id: string) {
  return getAllPapers().find((p) => p.id === id);
}

export function getTopics(): Topic[] {
  return JSON.parse(fs.readFileSync(path.join(DATA, "topics.json"), "utf8")).topics;
}

export function getTopic(slug: string) {
  return getTopics().find((t) => t.slug === slug);
}

/** Every date that has a daily report or papers, newest first. */
export function getDigestDates(): string[] {
  const dates = new Set([...getAllPapers().map((p) => p.digest_date), ...getDailyReports().map((r) => r.date)]);
  return [...dates].sort().reverse();
}

let dailyCache: DailyReport[] | null = null;

export function getDailyReports(): DailyReport[] {
  if (dailyCache) return dailyCache;
  const dir = path.join(DATA, "daily");
  dailyCache = fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith(".json"))
        .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as DailyReport)
        .sort((a, b) => b.date.localeCompare(a.date))
    : [];
  return dailyCache;
}

export function getDailyReport(date: string) {
  return getDailyReports().find((r) => r.date === date);
}

export function getPapersByDate(date: string) {
  return getAllPapers().filter((p) => p.digest_date === date);
}

export function getPapersByTopic(slug: string) {
  return getAllPapers().filter((p) => p.topics.includes(slug));
}

const PERIOD_DIR: Record<PeriodKind, string> = { weekly: "weekly", monthly: "monthly", yearly: "yearly" };

/** Weekly, monthly or yearly reviews, newest period first. */
export function getReviews(kind: PeriodKind): PeriodReview[] {
  const dir = path.join(DATA, PERIOD_DIR[kind]);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as PeriodReview)
    .filter((r) => r.kind === kind)
    .sort((a, b) => b.period.localeCompare(a.period));
}

/** Analysis in the requested language, falling back to English. */
export function analysisFor(p: Paper, lang: Lang): Analysis | undefined {
  return p.analysis[lang] ?? p.analysis.en;
}

/**
 * Related papers for internal linking: shared English keywords weigh most, then shared
 * topics and the same journal. Demo papers only ever link to other demo papers.
 */
export function relatedPapers(p: Paper, n = 5): Paper[] {
  const kw = new Set((p.analysis.en?.keywords ?? []).map((k) => k.toLowerCase()));
  return getAllPapers()
    .filter((q) => q.id !== p.id && !!q.demo === !!p.demo)
    .map((q) => {
      const sharedKw = (q.analysis.en?.keywords ?? []).filter((k) => kw.has(k.toLowerCase())).length;
      const sharedTopics = q.topics.filter((x) => p.topics.includes(x)).length;
      const sameVenue = p.venue && q.venue === p.venue ? 1 : 0;
      return { q, s: sharedKw * 3 + sharedTopics * 2 + sameVenue };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.q.digest_date.localeCompare(a.q.digest_date))
    .slice(0, n)
    .map((x) => x.q);
}

/** Site-level settings editors fill in (data/site.json). */
export interface SiteConfig {
  editor: { name: string; url: string; bio: Partial<Record<Lang, string>> };
  contact: string;
}

export function getSiteConfig(): SiteConfig {
  const f = path.join(DATA, "site.json");
  const raw = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  return { editor: { name: "", url: "", bio: {}, ...(raw.editor ?? {}) }, contact: raw.contact ?? "" };
}

/** Compact record shipped to the browser for search / keyword tracking. */
export interface IndexEntry {
  id: string;
  t: string; // original title
  tt: string; // translated title
  s: string; // tldr
  k: string[];
  a: string[];
  d: string;
  tp: string[];
  v: string | null;
}

export function searchIndex(lang: Lang): IndexEntry[] {
  return getAllPapers().map((p) => {
    const a = analysisFor(p, lang);
    return { id: p.id, t: p.title, tt: a?.title ?? p.title, s: a?.tldr ?? "", k: a?.keywords ?? [], a: p.authors.slice(0, 6), d: p.digest_date, tp: p.topics, v: p.venue };
  });
}
