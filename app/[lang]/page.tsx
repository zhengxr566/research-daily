import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getDigestDates, getPapersByDate, getTopics } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import Digest from "@/components/Digest";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { alternates: alternates(lang, "/") };
}

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const date = getDigestDates()[0];
  if (!date)
    return (
      <main className="wrap">
        <p className="lead" style={{ padding: "60px 0" }}>{t(lang).noPapers}</p>
      </main>
    );
  return <Digest lang={lang} date={date} papers={getPapersByDate(date)} topics={getTopics()} isToday />;
}
