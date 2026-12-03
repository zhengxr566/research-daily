import Link from "next/link";
import type { Lang, WeeklyReview } from "@/lib/types";
import { analysisFor, getPaper } from "@/lib/data";
import { formatDate, t } from "@/lib/i18n";

export default function WeeklyView({ lang, review, others }: { lang: Lang; review: WeeklyReview; others: WeeklyReview[] }) {
  const d = t(lang);
  const r = review.review[lang] ?? review.review.en;
  const papers = review.paper_ids.map(getPaper).filter(Boolean);
  return (
    <main className="wrap narrow">
      <section className="hero">
        <div className="eyebrow">{d.nav.weekly} · {review.week}</div>
        <div className="dateline">{formatDate(review.start, lang)} – {formatDate(review.end, lang)}</div>
        <h1 className="page-title">{r?.headline}</h1>
        <p className="lead">{d.weeklyIntro}</p>
      </section>
      {review.demo && <div className="notice">{d.demoNotice}</div>}
      {r && (
        <>
          <p style={{ fontSize: "1.08rem" }}>{r.overview}</p>
          <div className="section-label">{d.trends}</div>
          {r.trends.map((tr, i) => (
            <section className="analysis-section" key={i}>
              <h2><span className="num">{String(i + 1).padStart(2, "0")}</span>{tr.title}</h2>
              <p>{tr.body}</p>
            </section>
          ))}
          <section className="analysis-section commentary">
            <h2>{d.outlook}</h2>
            <p style={{ margin: 0 }}>{r.outlook}</p>
          </section>
        </>
      )}
      <div className="section-label">{d.papersThisWeek} · {papers.length}</div>
      {papers.map((p) => (
        <Link key={p!.id} className="list-row" href={`/${lang}/paper/${p!.id}/`}>
          <span className="title">{analysisFor(p!, lang)?.title ?? p!.title}</span>
          <span className="meta" style={{ whiteSpace: "nowrap" }}>{formatDate(p!.digest_date, lang, { month: "short", day: "numeric" })}</span>
        </Link>
      ))}
      {others.length > 1 && (
        <>
          <div className="section-label">{d.nav.archive}</div>
          {others.map((w) => (
            <Link key={w.week} className="list-row" href={`/${lang}/weekly/${w.week}/`}>
              <span className="title">{w.week} · {(w.review[lang] ?? w.review.en)?.headline}</span>
            </Link>
          ))}
        </>
      )}
      <p className="ai-notice">{d.aiNotice}</p>
    </main>
  );
}
