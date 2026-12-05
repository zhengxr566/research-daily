import Link from "next/link";
import type { DailyReport, L, Lang, Paper, Theme, Topic } from "@/lib/types";
import { analysisFor } from "@/lib/data";
import { formatDate, formatDateLong, t } from "@/lib/i18n";

export default function DailyView({
  lang,
  report,
  papers,
  themes,
  isToday = false,
}: {
  lang: Lang;
  report: DailyReport;
  papers: Paper[];
  topics?: Topic[];
  themes: Theme[];
  isToday?: boolean;
}) {
  const d = t(lang);
  const tx = (x: L<string> | undefined) => (x ? (x[lang] ?? x.en ?? "") : "");
  const byId = new Map(papers.map((p) => [p.id, p]));
  const themeName = new Map(themes.map((th) => [th.slug, th.name[lang]]));
  const num = (i: number) => String(i + 1).padStart(2, "0");
  const hsIndex = new Map(report.hotspots.map((h, i) => [h.id, i]));

  const ThemeChips = ({ slugs }: { slugs?: string[] }) =>
    slugs?.length ? (
      <ul className="chips">
        {slugs.map((s) => (
          <li key={s}>{themeName.get(s) ?? s}</li>
        ))}
      </ul>
    ) : null;

  return (
    <main className="wrap">
      <section className="hero">
        <div className="eyebrow">{d.dailyUpdate}</div>
        <h1>{isToday ? d.todaysDigest : d.digestFor}</h1>
        <div className="dateline">{formatDateLong(report.date, lang)}</div>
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
          <li className="stats-link">
            <Link href={`/${lang}/insights/`}>{d.nav.insights} →</Link>
            <Link href={`/${lang}/method/`}>{d.methodShort} →</Link>
          </li>
        </ul>
        {report.coverage && (
          <p className="coverage-line">
            {d.coverageLine
              .replace("{q}", String(report.coverage.queries))
              .replace("{s}", String(report.coverage.stories))
              .replace("{m}", String(report.coverage.multi_outlet_stories))
              .replace("{p}", String(report.coverage.papers_candidates ?? "–"))
              .replace("{n}", String(report.coverage.papers_selected ?? papers.length))}
          </p>
        )}
      </section>

      <div className="section-label" id="hotspots">
        <span className="key key-research" />
        {d.hotspots}
      </div>
      <div className="hotspots">
        {report.hotspots.map((h, i) => (
          <article className="card hotspot" key={h.id} id={`hotspot-${h.id}`}>
            <div className="hotspot-head">
              <span className="idx">{num(i)}</span>
              <ThemeChips slugs={h.themes} />
            </div>
            <h3>{tx(h.title)}</h3>
            <p className="brief">{tx(h.summary)}</p>
            {h.paper_ids.length > 0 && (
              <ul className="mini-list">
                {h.paper_ids.map((id) => {
                  const p = byId.get(id);
                  if (!p) return null;
                  return (
                    <li key={id}>
                      <Link href={`/${lang}/paper/${id}/`}>{analysisFor(p, lang)?.title ?? p.title}</Link>
                      {p.venue && <span className="meta"> · {p.venue.split(":")[0]}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </article>
        ))}
      </div>

      <div className="section-label" id="events">
        <span className="key key-society" />
        {d.events}
      </div>
      <ol className="event-list">
        {report.events.map((e) => (
          <li className="event-row" key={e.id} id={`event-${e.id}`}>
            <span className={`region region-${e.region}`}>{d.region[e.region] ?? e.region}</span>
            <div className="event-body">
              <a className="event-title" href={e.url} target="_blank" rel="noopener noreferrer">
                {tx(e.title)}
                <span className="ext">↗</span>
              </a>
              <p className="brief">{tx(e.summary)}</p>
              {tx(e.link) && <p className="brief note">{tx(e.link)}</p>}
              <div className="event-foot">
                <ThemeChips slugs={e.themes} />
                {!!e.criteria?.length && (
                  <Link className="criteria" href={`/${lang}/method/#social-hotspot`}>
                    {e.criteria.map((c) => d.criteria[c]).join(" · ")}
                  </Link>
                )}
                {e.hotspot_ids
                  .filter((hid) => hsIndex.has(hid))
                  .map((hid) => (
                    <a key={hid} className="hs-ref" href={`#hotspot-${hid}`}>
                      {d.research} {num(hsIndex.get(hid)!)}
                    </a>
                  ))}
              </div>
            </div>
            <span className="event-src meta">
              {e.source}
              {e.outlets ? <><br /><span className="outlets">{d.outletsN.replace("{n}", String(e.outlets))}</span></> : null}
              <br />
              {formatDate(e.published, lang, { month: "short", day: "numeric" })}
            </span>
          </li>
        ))}
      </ol>
      <p className="ai-notice">{d.eventsNotice}</p>

      {papers.length > 0 && (
        <>
          <div className="section-label" id="papers">
            {d.todaysPapers}
          </div>
          <ol className="paper-list">
            {papers.map((p) => {
              const a = analysisFor(p, lang);
              return (
                <li key={p.id}>
                  <Link href={`/${lang}/paper/${p.id}/`} className="paper-title">
                    {a?.title ?? p.title}
                  </Link>
                  {a?.tldr && <p className="brief">{a.tldr}</p>}
                  <span className="meta">
                    {p.venue ? p.venue.split(":")[0] : p.source}
                    {typeof p.journal_impact === "number" && ` · ${d.journalImpact} ${p.journal_impact.toFixed(1)}`}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
      <p className="ai-notice">{d.aiNotice}</p>
    </main>
  );
}
