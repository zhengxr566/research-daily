import Link from "next/link";
import type { Lang, Paper, Topic } from "@/lib/types";
import { formatDateLong, t } from "@/lib/i18n";
import PaperCard from "./PaperCard";

export default function Digest({ lang, date, papers, topics, isToday = false }: { lang: Lang; date: string; papers: Paper[]; topics: Topic[]; isToday?: boolean }) {
  const d = t(lang);
  const featured = papers.find((p) => p.featured) ?? papers[0];
  const rest = papers.filter((p) => p !== featured);
  const anyDemo = papers.some((p) => p.demo);
  const counts = topics.map((tp) => ({ tp, n: papers.filter((p) => p.topics.includes(tp.slug)).length })).filter((x) => x.n);
  return (
    <main className="wrap">
      <section className="hero">
        <div className="eyebrow">
          {d.siteName} · {d.dailyUpdate}
        </div>
        <div className="dateline">{formatDateLong(date, lang)}</div>
        <h1>{isToday ? d.todaysDigest : d.digestFor}</h1>
        <p className="lead">{d.tagline}</p>
        <ul className="tags" style={{ marginTop: 18 }}>
          {counts.map(({ tp, n }) => (
            <li key={tp.slug}>
              <Link className="tag topic" href={`/${lang}/${tp.slug}/`}>
                {tp.name[lang]} · {n}
              </Link>
            </li>
          ))}
        </ul>
      </section>
      {anyDemo && <div className="notice">{d.demoNotice}</div>}
      {featured && (
        <>
          <div className="section-label">{d.featured}</div>
          <PaperCard paper={featured} lang={lang} topics={topics} featured />
        </>
      )}
      {rest.length > 0 && (
        <>
          <div className="section-label">
            {d.more} · {rest.length} {d.papers}
          </div>
          <div className="grid">
            {rest.map((p) => (
              <PaperCard key={p.id} paper={p} lang={lang} topics={topics} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
