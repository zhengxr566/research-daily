import type { Metadata } from "next";
import Link from "next/link";
import type { Lang } from "@/lib/types";
import { getDigestDates, getPapersByDate } from "@/lib/data";
import { alternates } from "@/lib/site";
import { formatDateLong, t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { title: t(lang).nav.archive, alternates: alternates(lang, "/archive/") };
}

export default async function Archive({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const d = t(lang);
  return (
    <main className="wrap narrow">
      <section className="hero">
        <h1 className="page-title">{d.nav.archive}</h1>
      </section>
      {getDigestDates().map((date) => (
        <Link key={date} className="list-row" href={`/${lang}/date/${date}/`}>
          <span className="title">{formatDateLong(date, lang)}</span>
          <span className="meta">
            {getPapersByDate(date).length} {d.papers}
          </span>
        </Link>
      ))}
    </main>
  );
}
