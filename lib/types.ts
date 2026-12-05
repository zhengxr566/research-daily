export const LANGS = ["en", "zh", "zh-hant", "ja"] as const;
export type Lang = (typeof LANGS)[number];

/** Text in each site language (English first, others may be missing and fall back to English). */
export type L<T> = Partial<Record<Lang, T>>;

/**
 * One language version of a paper summary. Daily papers carry the short form (title, tldr,
 * keywords); older papers also carry the full nine-section analysis.
 */
export interface Analysis {
  title: string; // translated title (original title kept separately)
  tldr: string; // one-sentence summary
  keywords: string[];
  background?: string;
  objective?: string;
  methodology?: string;
  findings?: string[];
  contributions?: string[];
  limitations?: string[];
  commentary?: string;
}

/** A cluster of the day's new papers that share a theme. */
export interface Hotspot {
  id: string;
  title: L<string>;
  summary: L<string>;
  paper_ids: string[];
  themes?: string[]; // slugs from data/themes.json
}

export type Region = "global" | "china" | "japan" | "asia" | "europe" | "americas" | "other";

/** A news event relevant to cities, transport or landscape, linked to research. */
export interface SocialEvent {
  id: string;
  title: L<string>;
  summary: L<string>; // our own short summary, never copied text
  link?: L<string>; // optional one-line note on the research connection
  region: Region;
  source: string; // outlet name
  url: string;
  published: string; // YYYY-MM-DD
  hotspot_ids: string[];
  themes?: string[];
}

export interface DailyReport {
  date: string;
  overview: L<string>;
  hotspots: Hotspot[];
  events: SocialEvent[];
}

export type PeriodKind = "weekly" | "monthly" | "yearly";

export interface PeriodSection {
  title: string;
  body: string;
}

/** Weekly / monthly / yearly synthesis of hotspots, events, how they connect, and research gaps. */
export interface PeriodReview {
  kind: PeriodKind;
  period: string; // 2026-W49 | 2026-12 | 2026
  start: string;
  end: string;
  updated: string; // monthly and yearly reviews are revised as the period goes on
  daily_dates: string[];
  paper_ids: string[];
  review: L<{
    headline: string;
    overview: string;
    hotspots: PeriodSection[];
    events: PeriodSection[];
    connections: PeriodSection[];
    gaps: PeriodSection[];
    outlook: string;
  }>;
  demo?: boolean;
}

export interface Paper {
  id: string;
  title: string; // original title, never translated
  authors: string[];
  venue: string | null;
  published: string; // YYYY-MM-DD
  doi: string | null;
  url: string;
  pdf_url: string | null;
  source: string; // openalex | arxiv | ...
  source_ids: Record<string, string>;
  topics: string[];
  digest_date: string; // the day it appeared in the digest
  featured?: boolean;
  citations?: number | null;
  open_access?: boolean;
  journal_impact?: number | null; // OpenAlex 2-yr mean citedness of the venue
  journal_h_index?: number | null;
  reviewed_by?: string; // set when a human editor has checked the analysis against the paper
  editor_note?: Partial<Record<Lang, string>>; // optional short note written by the editor
  analysis: Partial<Record<Lang, Analysis>>;
  model?: string;
  generated_at?: string;
  demo?: boolean;
}

export interface Theme {
  slug: string;
  name: Record<Lang, string>;
}

export interface Topic {
  slug: string;
  primary?: boolean;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
}

