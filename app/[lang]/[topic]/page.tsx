import type { Metadata } from "next";
import { LANGS, type Lang } from "@/lib/types";
import { getPapersByTopic, getTopic, getTopics } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import PaperCard from "@/components/PaperCard";

// SEO-friendly topic URLs: /zh/urban-planning/, /ja/transportation/ …
export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.flatMap((lang) => getTopics().map((tp) => ({ lang, topic: tp.slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; topic: string }> }): Promise<Metadata> {
  const { lang: l, topic } = await params; const lang = l as Lang;
  const tp = getTopic(topic)!;
  return { title: tp.name[lang], description: tp.description[lang], alternates: alternates(lang, `/${topic}/`) };
}

export default async function TopicPage({ params }: { params: Promise<{ lang: string; topic: string }> }) {
  const { lang: l, topic } = await params; const lang = l as Lang;
  const tp = getTopic(topic)!;
  const papers = getPapersByTopic(topic);
  const topics = getTopics();
  return (
    <main className="wrap">
      <section className="hero">
        <div className="eyebrow">{t(lang).nav.topics}</div>
        <h1 className="page-title">{tp.name[lang]}</h1>
        <p className="lead">{tp.description[lang]}</p>
      </section>
      {papers.length === 0 && <p className="meta">{t(lang).noPapers}</p>}
      <div className="grid">
        {papers.map((p) => (
          <PaperCard key={p.id} paper={p} lang={lang} topics={topics} />
        ))}
      </div>
    </main>
  );
}
