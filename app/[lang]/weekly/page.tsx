import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getWeeklyReviews } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import WeeklyView from "@/components/WeeklyView";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  const latest = getWeeklyReviews()[0];
  return { title: t(lang).nav.weekly, alternates: alternates(lang, "/weekly/"), robots: !latest || latest.demo ? { index: false, follow: true } : undefined };
}

export default async function WeeklyIndex({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const all = getWeeklyReviews();
  if (!all.length)
    return (
      <main className="wrap"><section className="hero"><h1 className="page-title">{t(lang).nav.weekly}</h1><p className="lead">{t(lang).noPapers}</p></section></main>
    );
  return <WeeklyView lang={lang} review={all[0]} others={all} />;
}
