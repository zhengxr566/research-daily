import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/types";
import { getAllPapers, getDailyReport, getDigestDates, getPapersByDate, getReviews } from "@/lib/data";
import { alternates } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = getDigestDates()[0];
  // only real (non-demo) content goes into the sitemap
  const realDates = getDigestDates().filter((d) => getDailyReport(d) || getPapersByDate(d).some((p) => !p.demo));
  const reviews = (["weekly", "monthly", "yearly"] as const).flatMap((k) => getReviews(k).filter((r) => !r.demo));
  const kinds = [...new Set(reviews.map((r) => r.kind))];
  const paths: { p: string; lastModified?: string; priority: number }[] = [
    { p: "/", lastModified: latest, priority: 1 },
    { p: "/insights/", lastModified: latest, priority: 0.6 },
    { p: "/archive/", lastModified: latest, priority: 0.5 },
    { p: "/method/", lastModified: latest, priority: 0.4 },
    { p: "/about/", priority: 0.4 },
    ...kinds.map((k) => ({ p: `/${k}/`, lastModified: reviews.find((r) => r.kind === k)!.updated, priority: 0.7 })),
    ...realDates.map((d) => ({ p: `/date/${d}/`, lastModified: d, priority: 0.6 })),
    ...reviews.map((r) => ({ p: `/${r.kind}/${r.period}/`, lastModified: r.updated, priority: 0.6 })),
    ...getAllPapers().filter((x) => !x.demo).map((x) => ({ p: `/paper/${x.id}/`, lastModified: x.digest_date, priority: 0.8 })),
  ];
  return paths.flatMap(({ p, lastModified, priority }) =>
    LANGS.map((lang) => {
      const alt = alternates(lang, p);
      return { url: alt.canonical, lastModified, priority, alternates: { languages: alt.languages } };
    })
  );
}
