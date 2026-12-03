import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getTopics } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import { SearchClient } from "@/components/SearchClient";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { title: t(lang).nav.search, alternates: alternates(lang, "/search/") };
}

export default async function SearchPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const d = t(lang);
  return (
    <main className="wrap narrow">
      <section className="hero"><h1 className="page-title">{d.nav.search}</h1></section>
      <SearchClient
        lang={lang}
        topics={getTopics().map((tp) => ({ slug: tp.slug, name: tp.name[lang] }))}
        labels={{ placeholder: d.searchPlaceholder, results: d.results, allTopics: d.allTopics, addKeyword: d.addKeyword, matching: d.matching, intro: d.keywordsIntro }}
      />
    </main>
  );
}
