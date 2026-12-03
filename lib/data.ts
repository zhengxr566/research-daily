import fs from "node:fs";
import path from "node:path";
import type { Analysis, Lang, Paper, Topic, WeeklyReview } from "./types";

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

export function getDigestDates(): string[] {
  return [...new Set(getAllPapers().map((p) => p.digest_date))].sort().reverse();
}

export function getPapersByDate(date: string) {
  return getAllPapers().filter((p) => p.digest_date === date);
}

export function getPapersByTopic(slug: string) {
  return getAllPapers().filter((p) => p.topics.includes(slug));
}

export function getWeeklyReviews(): WeeklyReview[] {
  const dir = path.join(DATA, "weekly");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as WeeklyReview)
    .sort((a, b) => b.week.localeCompare(a.week));
}

/** Analysis in the requested language, falling back to English. */
export function analysisFor(p: Paper, lang: Lang): Analysis | undefined {
  return p.analysis[lang] ?? p.analysis.en;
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
