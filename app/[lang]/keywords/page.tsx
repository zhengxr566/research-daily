import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getTopics } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import { KeywordClient } from "@/components/SearchClient";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { title: t(lang).nav.keywords, alternates: alternates(lang, "/keywords/"), robots: { index: false } };
}

export default async function KeywordsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const d = t(lang);
  return (
    <main className="wrap narrow">
      <section className="hero"><h1 className="page-title">{d.nav.keywords}</h1></section>
      <KeywordClient
        lang={lang}
        topics={getTopics().map((tp) => ({ slug: tp.slug, name: tp.name[lang] }))}
        labels={{ placeholder: d.searchPlaceholder, results: d.results, allTopics: d.allTopics, addKeyword: d.addKeyword, matching: d.matching, intro: d.keywordsIntro }}
      />
    </main>
  );
}
