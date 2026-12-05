import Link from "next/link";
import type { DailyReport, L, Lang, Paper, Topic } from "@/lib/types";
import { analysisFor } from "@/lib/data";
import { formatDate, formatDateLong, t } from "@/lib/i18n";
import PaperCard from "./PaperCard";

export default function DailyView({
  lang,
  report,
  papers,
  topics,
  isToday = false,
}: {
  lang: Lang;
  report: DailyReport;
  papers: Paper[];
  topics: Topic[];
  isToday?: boolean;
}) {
  const d = t(lang);
  const tx = (x: L<string> | undefined) => (x ? (x[lang] ?? x.en ?? "") : "");
  const byId = new Map(papers.map((p) => [p.id, p]));
  const num = (i: number) => String(i + 1).padStart(2, "0");
  const hsName = new Map(
    report.hotspots.map((h, i) => [h.id, `${num(i)} ${tx(h.title)}`]),
  );
  return (
    <main className="wrap">
      <section className="hero">
        <div className="eyebrow">
          {d.siteName} · {d.dailyUpdate}
        </div>
        <div className="dateline">{formatDateLong(report.date, lang)}</div>
        <h1>{isToday ? d.todaysDigest : d.digestFor}</h1>
        <p className="lead">{tx(report.overview) || d.tagline}</p>
        <ul className="stats">
          <li>
            <a href="#hotspots">
              <b>{report.hotspots.length}</b>
              <span>{d.hotspots}</span>
            </a>
          </li>
          <li>
            <a href="#events">
              <b>{report.events.length}</b>
              <span>{d.events}</span>
            </a>
          </li>
          {papers.length > 0 && (
            <li>
              <a href="#papers">
                <b>{papers.length}</b>
                <span>{d.todaysPapers}</span>
              </a>
            </li>
          )}
        </ul>
      </section>

      <div className="section-label" id="hotspots">
        {d.hotspots}
      </div>
      <div className="hotspots">
        {report.hotspots.map((h, i) => (
          <article className="card hotspot" key={h.id} id={`hotspot-${h.id}`}>
            <span className="big-num">{num(i)}</span>
            <h3>{tx(h.title)}</h3>
            <p style={{ margin: "6px 0 0" }}>{tx(h.summary)}</p>
            {h.paper_ids.length > 0 && (
              <ul className="mini-list">
                {h.paper_ids.map((id) => {
                  const p = byId.get(id);
                  if (!p) return null;
                  return (
                    <li key={id}>
                      <Link href={`/${lang}/paper/${id}/`}>
                        {analysisFor(p, lang)?.title ?? p.title}
                      </Link>
                      {p.venue && (
                        <span className="meta"> · {p.venue.split(":")[0]}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        ))}
      </div>

      <div className="section-label" id="events">
        {d.events}
      </div>
      <div className="grid">
        {report.events.map((e) => (
          <article className="card event" key={e.id} id={`event-${e.id}`}>
            <div className="meta">
              <span className={`region region-${e.region}`}>
                {d.region[e.region] ?? e.region}
              </span>
              <span className="dot">·</span>
              {e.source}
              <span className="dot">·</span>
              {formatDate(e.published, lang)}
            </div>
            <h3>
              <a href={e.url} target="_blank" rel="noopener noreferrer">
                {tx(e.title)} ↗
              </a>
            </h3>
            <p style={{ margin: "6px 0 0" }}>{tx(e.summary)}</p>
            {tx(e.link) && (
              <p className="event-link">
                <strong>{d.researchLink}</strong>
                {tx(e.link)}
              </p>
            )}
            {e.hotspot_ids.length > 0 && (
              <ul className="tags">
                {e.hotspot_ids
                  .filter((hid) => hsName.has(hid))
                  .map((hid) => (
                    <li key={hid}>
                      <a className="tag" href={`#hotspot-${hid}`}>
                        {hsName.get(hid)}
                      </a>
                    </li>
                  ))}
              </ul>
            )}
          </article>
        ))}
      </div>
      <p className="ai-notice">{d.eventsNotice}</p>

      {papers.length > 0 && (
        <>
          <div className="section-label" id="papers">
            {d.todaysPapers}
          </div>
          <div className="grid">
            {papers.map((p) => (
              <PaperCard key={p.id} paper={p} lang={lang} topics={topics} />
            ))}
          </div>
        </>
      )}
      <p className="ai-notice">{d.aiNotice}</p>
    </main>
  );
}
