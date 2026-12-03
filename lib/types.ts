export const LANGS = ["en", "zh", "zh-hant", "ja"] as const;
export type Lang = (typeof LANGS)[number];

/** One language version of the AI analysis. Generated once in English, then translated. */
export interface Analysis {
  title: string; // translated title (original title kept separately)
  tldr: string; // one-sentence summary
  background: string;
  objective: string;
  methodology: string;
  findings: string[];
  contributions: string[];
  limitations: string[];
  commentary: string;
  keywords: string[];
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

export interface Topic {
  slug: string;
  primary?: boolean;
  name: Record<Lang, string>;
  description: Record<Lang, string>;
}

export interface WeeklyReview {
  week: string; // e.g. 2026-W49
  start: string;
  end: string;
  paper_ids: string[];
  review: Partial<
    Record<
      Lang,
      { headline: string; overview: string; trends: { title: string; body: string }[]; outlook: string }
    >
  >;
  demo?: boolean;
}
