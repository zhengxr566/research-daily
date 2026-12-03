import { LANGS, type Lang } from "./types";
import { HREFLANG } from "./i18n";

// Strip BOMs / whitespace that can sneak into env values (e.g. when piped from Windows PowerShell),
// otherwise `new URL(SITE_URL)` throws and the whole build fails.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://researchdaily.com")
  .replace(/[﻿​\s]/g, "")
  .replace(/\/$/, "");

/** Default share image (public/og.png, 1200×630). */
export const OG_IMAGE = { url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: "Research Daily" };

export function isLang(x: string): x is Lang {
  return (LANGS as readonly string[]).includes(x);
}

/** Build hreflang alternates for a path that exists in every language, e.g. "/paper/abc/". */
export function alternates(lang: Lang, subpath: string) {
  const languages: Record<string, string> = {};
  for (const l of LANGS) languages[HREFLANG[l]] = `${SITE_URL}/${l}${subpath}`;
  languages["x-default"] = `${SITE_URL}/en${subpath}`;
  // page-level alternates replace the layout's, so the RSS link is attached here for every page
  return {
    canonical: `${SITE_URL}/${lang}${subpath}`,
    languages,
    types: { "application/rss+xml": `${SITE_URL}/${lang}/feed.xml` },
  };
}
