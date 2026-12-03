import type { MetadataRoute } from "next";
import { LANGS } from "@/lib/types";
import { getAllPapers, getDigestDates, getPapersByDate, getTopics, getWeeklyReviews } from "@/lib/data";
import { alternates } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const latest = getDigestDates()[0];
  // only real (non-demo) content goes into the sitemap
  const realDates = getDigestDates().filter((d) => getPapersByDate(d).some((p) => !p.demo));
  const realWeeks = getWeeklyReviews().filter((w) => !w.demo);
  const paths: { p: string; lastModified?: string; priority: number }[] = [
    { p: "/", lastModified: latest, priority: 1 },
    { p: "/topics/", priority: 0.6 },
    { p: "/archive/", lastModified: latest, priority: 0.5 },
    { p: "/about/", priority: 0.4 },
    ...(realWeeks.length ? [{ p: "/weekly/", lastModified: realWeeks[0].end, priority: 0.7 }] : []),
    ...getTopics().map((tp) => ({ p: `/${tp.slug}/`, lastModified: latest, priority: 0.8 })),
    ...realDates.map((d) => ({ p: `/date/${d}/`, lastModified: d, priority: 0.5 })),
    ...realWeeks.map((w) => ({ p: `/weekly/${w.week}/`, lastModified: w.end, priority: 0.6 })),
    ...getAllPapers().filter((x) => !x.demo).map((x) => ({ p: `/paper/${x.id}/`, lastModified: x.digest_date, priority: 0.9 })),
  ];
  return paths.flatMap(({ p, lastModified, priority }) =>
    LANGS.map((lang) => {
      const alt = alternates(lang, p);
      return { url: alt.canonical, lastModified, priority, alternates: { languages: alt.languages } };
    })
  );
}
