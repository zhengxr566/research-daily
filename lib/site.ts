import { LANGS, type Lang } from "./types";
import { HREFLANG } from "./i18n";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://researchdaily.com").replace(/\/$/, "");

export function isLang(x: string): x is Lang {
  return (LANGS as readonly string[]).includes(x);
}

/** Build hreflang alternates for a path that exists in every language, e.g. "/paper/abc/". */
export function alternates(lang: Lang, subpath: string) {
  const languages: Record<string, string> = {};
  for (const l of LANGS) languages[HREFLANG[l]] = `${SITE_URL}/${l}${subpath}`;
  languages["x-default"] = `${SITE_URL}/en${subpath}`;
  return { canonical: `${SITE_URL}/${lang}${subpath}`, languages };
}
