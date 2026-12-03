import type { Metadata } from "next";
import Link from "next/link";
import type { Lang } from "@/lib/types";
import { getPapersByTopic, getTopics } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { title: t(lang).nav.topics, alternates: alternates(lang, "/topics/") };
}

export default async function Topics({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const d = t(lang);
  return (
    <main className="wrap">
      <section className="hero">
        <h1 className="page-title">{d.nav.topics}</h1>
      </section>
      <div className="grid">
        {getTopics().map((tp) => (
          <Link key={tp.slug} href={`/${lang}/${tp.slug}/`} className="card topic-card">
            <div className="count">
              {getPapersByTopic(tp.slug).length} {d.papers}
            </div>
            <h3>{tp.name[lang]}</h3>
            <p className="meta" style={{ margin: 0 }}>{tp.description[lang]}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
