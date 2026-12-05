import Link from "next/link";
import type { Lang, Paper, Topic } from "@/lib/types";
import { formatDate, t } from "@/lib/i18n";
import { analysisFor } from "@/lib/data";

export default function PaperCard({ paper, lang, topics, featured = false }: { paper: Paper; lang: Lang; topics: Topic[]; featured?: boolean }) {
  const d = t(lang);
  const a = analysisFor(paper, lang);
  const href = `/${lang}/paper/${paper.id}/`;
  const showOrig = a && a.title.trim() !== paper.title.trim();
  const topicObjs = paper.topics.map((s) => topics.find((x) => x.slug === s)).filter(Boolean) as Topic[];
  const H = featured ? "h2" : "h3";
  return (
    <article className={`card ${featured ? "featured" : ""}`} data-paper-id={paper.id}>
      <div className="meta">
        {topicObjs.map((tp) => tp.name[lang]).join(" · ")}
        <span className="dot">·</span>
        {paper.venue ? paper.venue.split(":")[0] : paper.source}
        {typeof paper.journal_impact === "number" && <span title={d.journalImpactNote}> ({d.journalImpact} {paper.journal_impact.toFixed(1)})</span>}
        <span className="dot">·</span>
        {formatDate(paper.published, lang)}
        {paper.demo && (
          <>
            <span className="dot">·</span>Example
          </>
        )}
      </div>
      <H>
        <Link href={href}>{a?.title ?? paper.title}</Link>
      </H>
      {showOrig && <p className="orig-title">{paper.title}</p>}
      {a && (
        <>
          {featured && <div className="summary-label">{d.summary}</div>}
          <p style={{ margin: featured ? "0" : "6px 0 0" }}>{featured && a.objective ? `${a.tldr} ${a.objective}` : a.tldr}</p>
          <ul className="tags">
            {a.keywords.slice(0, featured ? 6 : 4).map((k) => (
              <li key={k} className="tag">
                {k}
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="card-actions">
        <Link className={featured ? "btn" : "btn ghost"} href={href}>
          {a?.background ? d.readAnalysis : d.details} →
        </Link>
        <a href={paper.doi ? `https://doi.org/${paper.doi}` : paper.url} target="_blank" rel="noopener noreferrer" className="meta">
          {d.readPaper} ↗
        </a>
        {featured && (
          <span className="meta">
            {paper.authors.slice(0, 3).join(", ")}
            {paper.authors.length > 3 ? " et al." : ""}
          </span>
        )}
      </div>
    </article>
  );
}
