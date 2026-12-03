import { LANGS, type Lang } from "@/lib/types";
import { analysisFor, getAllPapers } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { HREFLANG, t } from "@/lib/i18n";

// Emitted at build time as /{lang}/feed.xml — RSS 2.0 of the latest real (non-demo) papers.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export async function GET(_req: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const d = t(lang);
  const papers = getAllPapers().filter((p) => !p.demo).slice(0, 50);
  const items = papers
    .map((p) => {
      const a = analysisFor(p, lang);
      const url = `${SITE_URL}/${lang}/paper/${p.id}/`;
      const venue = p.venue ? p.venue.split(":")[0] : p.source;
      const desc = `${a?.tldr ?? ""}\n\n${p.title} — ${venue}${p.doi ? ` · https://doi.org/${p.doi}` : ""}`;
      return [
        "<item>",
        `<title>${esc(a?.title ?? p.title)}</title>`,
        `<link>${esc(url)}</link>`,
        `<guid isPermaLink="true">${esc(url)}</guid>`,
        `<pubDate>${new Date(p.digest_date + "T00:00:00Z").toUTCString()}</pubDate>`,
        `<description>${esc(desc)}</description>`,
        ...p.topics.map((tp) => `<category>${esc(tp)}</category>`),
        "</item>",
      ].join("");
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(d.siteName)}</title>
<link>${SITE_URL}/${lang}/</link>
<atom:link href="${SITE_URL}/${lang}/feed.xml" rel="self" type="application/rss+xml"/>
<description>${esc(d.tagline)}</description>
<language>${HREFLANG[lang]}</language>
${papers[0] ? `<lastBuildDate>${new Date(papers[0].digest_date + "T00:00:00Z").toUTCString()}</lastBuildDate>` : ""}
${items}
</channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
