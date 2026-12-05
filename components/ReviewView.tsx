import Link from "next/link";
import type { Lang, PeriodKind, PeriodReview, PeriodSection } from "@/lib/types";
import { analysisFor, getPaper } from "@/lib/data";
import { formatDate, t } from "@/lib/i18n";

function introFor(lang: Lang, kind: PeriodKind) {
  const d = t(lang);
  return { weekly: d.weeklyIntro, monthly: d.monthlyIntro, yearly: d.yearlyIntro }[kind];
}

function Sections({ label, items }: { label: string; items: PeriodSection[] }) {
  if (!items?.length) return null;
  return (
    <>
      <div className="section-label">{label}</div>
      {items.map((s, i) => (
        <section className="analysis-section" key={i}>
          <h2>
            <span className="num">{String(i + 1).padStart(2, "0")}</span>
            {s.title}
          </h2>
          <p>{s.body}</p>
        </section>
      ))}
    </>
  );
}

export function ReviewEmpty({ lang, kind }: { lang: Lang; kind: PeriodKind }) {
  const d = t(lang);
  return (
    <main className="wrap narrow">
      <section className="hero">
        <h1 className="page-title">{d.nav[kind]}</h1>
        <p className="lead">{introFor(lang, kind)}</p>
      </section>
      <p>{d.noReport}</p>
    </main>
  );
}

export default function ReviewView({ lang, review, others }: { lang: Lang; review: PeriodReview; others: PeriodReview[] }) {
  const d = t(lang);
  const kind = review.kind;
  const r = review.review[lang] ?? review.review.en;
  const papers = review.paper_ids.map(getPaper).filter(Boolean);
  return (
    <main className="wrap narrow">
      <section className="hero">
        <div className="eyebrow">
          {d.nav[kind]} · {review.period}
        </div>
        <div className="dateline">
          {formatDate(review.start, lang)} – {formatDate(review.end, lang)} · {d.updatedOn} {formatDate(review.updated, lang)}
        </div>
        <h1 className="page-title">{r?.headline}</h1>
        <p className="lead">{introFor(lang, kind)}</p>
      </section>
      {review.demo && <div className="notice">{d.demoNotice}</div>}
      {r && (
        <>
          <p style={{ fontSize: "1.08rem" }}>{r.overview}</p>
          <Sections label={d.hotspots} items={r.hotspots} />
          <Sections label={d.events} items={r.events} />
          <Sections label={d.connections} items={r.connections} />
          <Sections label={d.gaps} items={r.gaps} />
          {r.outlook && (
            <section className="analysis-section commentary">
              <h2>{d.outlook}</h2>
              <p style={{ margin: 0 }}>{r.outlook}</p>
            </section>
          )}
        </>
      )}
      {review.daily_dates.length > 0 && (
        <>
          <div className="section-label">
            {d.daysInPeriod} · {review.daily_dates.length}
          </div>
          <ul className="tags">
            {review.daily_dates.map((dt) => (
              <li key={dt}>
                <Link className="tag topic" href={`/${lang}/date/${dt}/`}>
                  {formatDate(dt, lang, { month: "short", day: "numeric" })}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {papers.length > 0 && (
        <>
          <div className="section-label">
            {d.papersInPeriod} · {papers.length}
          </div>
          {papers.map((p) => (
            <Link key={p!.id} className="list-row" href={`/${lang}/paper/${p!.id}/`}>
              <span className="title">{analysisFor(p!, lang)?.title ?? p!.title}</span>
              <span className="meta" style={{ whiteSpace: "nowrap" }}>
                {formatDate(p!.digest_date, lang, { month: "short", day: "numeric" })}
              </span>
            </Link>
          ))}
        </>
      )}
      {others.length > 1 && (
        <>
          <div className="section-label">{d.nav.archive}</div>
          {others.map((w) => (
            <Link key={w.period} className="list-row" href={`/${lang}/${kind}/${w.period}/`}>
              <span className="title">
                {w.period} · {(w.review[lang] ?? w.review.en)?.headline}
              </span>
            </Link>
          ))}
        </>
      )}
      <p className="ai-notice">{d.aiNotice}</p>
    </main>
  );
}
