import type { Metadata } from "next";
import Link from "next/link";
import { LANGS, type Lang } from "@/lib/types";
import { analysisFor, getAllPapers, getPaper, getTopics, relatedPapers } from "@/lib/data";
import { alternates, OG_IMAGE, SITE_URL } from "@/lib/site";
import { formatDate, HREFLANG, t } from "@/lib/i18n";

export const dynamicParams = false;
export function generateStaticParams() {
  const ids = getAllPapers().map((p) => p.id);
  return LANGS.flatMap((lang) => ids.map((id) => ({ lang, id })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; id: string }> }): Promise<Metadata> {
  const { lang: l, id } = await params; const lang = l as Lang;
  const p = getPaper(id)!;
  const a = analysisFor(p, lang);
  return {
    title: a?.title ?? p.title,
    description: a?.tldr,
    alternates: alternates(lang, `/paper/${id}/`),
    openGraph: { type: "article", title: a?.title ?? p.title, description: a?.tldr, images: [OG_IMAGE], publishedTime: p.digest_date },
    // demo content must never be indexed as if it were a real paper
    robots: p.demo ? { index: false, follow: true } : undefined,
  };
}

export default async function PaperPage({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang: l, id } = await params; const lang = l as Lang;
  const p = getPaper(id)!;
  const a = analysisFor(p, lang);
  const d = t(lang);
  const related = relatedPapers(p, 5);
  const editorNote = p.editor_note?.[lang] ?? p.editor_note?.en;
  const topics = getTopics().filter((tp) => p.topics.includes(tp.slug));
  const link = p.doi ? `https://doi.org/${p.doi}` : p.url;

  // schema.org structured data: lets search engines tie the summary to the original paper
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a?.title ?? p.title,
    inLanguage: HREFLANG[lang],
    description: a?.tldr,
    datePublished: p.digest_date,
    url: `${SITE_URL}/${lang}/paper/${p.id}/`,
    about: {
      "@type": "ScholarlyArticle",
      name: p.title,
      author: p.authors.map((name) => ({ "@type": "Person", name })),
      datePublished: p.published,
      isPartOf: p.venue ? { "@type": "Periodical", name: p.venue } : undefined,
      sameAs: link,
      identifier: p.doi ?? undefined,
    },
  };

  let n = 0;
  const num = () => String(++n).padStart(2, "0");

  return (
    <main className="wrap narrow">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="paper-head">
        <ul className="tags" style={{ margin: 0 }}>
          {topics.map((tp) => (
            <li key={tp.slug}>
              <span className="tag topic">{tp.name[lang]}</span>
            </li>
          ))}
          <li>
            <Link className="tag topic" href={`/${lang}/date/${p.digest_date}/`}>{formatDate(p.digest_date, lang)}</Link>
          </li>
        </ul>
        <h1>{a?.title ?? p.title}</h1>
        {a && a.title !== p.title && <p className="orig-title" style={{ fontSize: "1rem" }}>{p.title}</p>}
        {p.demo && <div className="notice">{d.demoNotice}</div>}
        {a && <p className="tldr">{a.tldr}</p>}
        <div className="card-actions" style={{ marginTop: 0 }}>
          <a className="btn" href={link} target="_blank" rel="noopener noreferrer">{d.readPaper} ↗</a>
          {p.pdf_url && p.pdf_url !== link && !p.pdf_url.includes("doi.org/") && <a className="btn ghost" href={p.pdf_url} target="_blank" rel="noopener noreferrer">PDF ↗</a>}
        </div>
      </header>

      <section className="analysis-section">
        <h2><span className="num">{num()}</span>{d.sections.biblio}</h2>
        <dl className="biblio">
          <dt>{d.authors}</dt>
          <dd>{p.authors.join(", ")}</dd>
          {p.venue && (<><dt>{d.venue}</dt><dd>{p.venue}</dd></>)}
          <dt>{d.published}</dt>
          <dd>{formatDate(p.published, lang)}</dd>
          {p.doi && (<><dt>DOI</dt><dd><a href={`https://doi.org/${p.doi}`} target="_blank" rel="noopener noreferrer">{p.doi}</a></dd></>)}
          {typeof p.journal_impact === "number" && (
            <>
              <dt>{d.journalImpact}</dt>
              <dd>
                {p.journal_impact.toFixed(1)}
                {typeof p.journal_h_index === "number" && <> · h-index {p.journal_h_index}</>}
                <span className="meta"> ({d.journalImpactNote})</span>
              </dd>
            </>
          )}
          {typeof p.citations === "number" && (<><dt>{d.citations}</dt><dd>{p.citations}</dd></>)}
          <dt>{d.source}</dt>
          <dd>{p.source}{p.open_access ? " · Open Access" : ""}</dd>
        </dl>
      </section>

      {a && (
        <>
          {a.background && <Section n={num()} title={d.sections.background}><p>{a.background}</p></Section>}
          {a.objective && <Section n={num()} title={d.sections.objective}><p>{a.objective}</p></Section>}
          {a.methodology && <Section n={num()} title={d.sections.methodology}><p>{a.methodology}</p></Section>}
          {a.findings?.length ? <Section n={num()} title={d.sections.findings}><List items={a.findings} /></Section> : null}
          {a.contributions?.length ? <Section n={num()} title={d.sections.contributions}><List items={a.contributions} /></Section> : null}
          {a.limitations?.length ? <Section n={num()} title={d.sections.limitations}><List items={a.limitations} /></Section> : null}
          {a.commentary && (
            <section className="analysis-section commentary">
              <h2><span className="num">{num()}</span>{d.sections.commentary}</h2>
              <p style={{ margin: 0 }}>{a.commentary}</p>
            </section>
          )}
          {editorNote && (
            <section className="analysis-section card">
              <h2>{d.editorNote}{p.reviewed_by && <span className="meta" style={{ fontSize: "0.85rem" }}> · {p.reviewed_by}</span>}</h2>
              <p style={{ margin: 0 }}>{editorNote}</p>
            </section>
          )}
          <ul className="tags">{a.keywords.map((k) => <li key={k} className="tag">{k}</li>)}</ul>
        </>
      )}

      {related.length > 0 && (
        <section className="analysis-section">
          <div className="section-label">{d.related}</div>
          {related.map((q) => (
            <Link key={q.id} className="list-row" href={`/${lang}/paper/${q.id}/`}>
              <span className="title">{analysisFor(q, lang)?.title ?? q.title}</span>
              <span className="meta" style={{ whiteSpace: "nowrap" }}>{(q.venue ?? q.source).split(":")[0].slice(0, 32)}</span>
            </Link>
          ))}
        </section>
      )}

      <p className="ai-notice">
        {p.reviewed_by ? <>✓ {d.reviewedBy} {p.reviewed_by} · </> : !p.demo && <>{d.notReviewed} · </>}
        {d.aiNotice}
        {p.model && <> · {d.generatedBy}: {p.model}</>}
        {" · "}<Link href={`/${lang}/about/`}>{d.about}</Link>
      </p>
    </main>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="analysis-section">
      <h2><span className="num">{n}</span>{title}</h2>
      {children}
    </section>
  );
}

function List({ items }: { items: string[] }) {
  return <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}
