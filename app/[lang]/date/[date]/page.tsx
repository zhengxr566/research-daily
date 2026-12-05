import type { Metadata } from "next";
import { LANGS, type Lang } from "@/lib/types";
import { getDailyReport, getDigestDates, getPapersByDate, getTopics } from "@/lib/data";
import { alternates } from "@/lib/site";
import { formatDate, t } from "@/lib/i18n";
import Digest from "@/components/Digest";
import DailyView from "@/components/DailyView";

export const dynamicParams = false;
export function generateStaticParams() {
  const dates = getDigestDates();
  return LANGS.flatMap((lang) => dates.map((date) => ({ lang, date })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; date: string }> }): Promise<Metadata> {
  const { lang: l, date } = await params; const lang = l as Lang;
  const allDemo = !getDailyReport(date) && getPapersByDate(date).every((p) => p.demo);
  return {
    title: `${t(lang).digestFor} · ${formatDate(date, lang)}`,
    alternates: alternates(lang, `/date/${date}/`),
    robots: allDemo ? { index: false, follow: true } : undefined,
  };
}

export default async function DatePage({ params }: { params: Promise<{ lang: string; date: string }> }) {
  const { lang: l, date } = await params; const lang = l as Lang;
  const report = getDailyReport(date);
  if (report) return <DailyView lang={lang} report={report} papers={getPapersByDate(date)} topics={getTopics()} />;
  return <Digest lang={lang} date={date} papers={getPapersByDate(date)} topics={getTopics()} />;
}
