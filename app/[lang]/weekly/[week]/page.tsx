import type { Metadata } from "next";
import { LANGS, type Lang } from "@/lib/types";
import { getWeeklyReviews } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import WeeklyView from "@/components/WeeklyView";

export const dynamicParams = false;
export function generateStaticParams() {
  const weeks = getWeeklyReviews().map((w) => w.week);
  // static export needs at least one param set; a placeholder keeps the build green before the first weekly run
  if (!weeks.length) return LANGS.map((lang) => ({ lang, week: "none" }));
  return LANGS.flatMap((lang) => weeks.map((week) => ({ lang, week })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; week: string }> }): Promise<Metadata> {
  const { lang: l, week } = await params; const lang = l as Lang;
  const review = getWeeklyReviews().find((w) => w.week === week);
  return {
    title: `${t(lang).nav.weekly} · ${week}`,
    alternates: alternates(lang, `/weekly/${week}/`),
    robots: !review || review.demo ? { index: false, follow: true } : undefined,
  };
}

export default async function WeekPage({ params }: { params: Promise<{ lang: string; week: string }> }) {
  const { lang: l, week } = await params; const lang = l as Lang;
  const all = getWeeklyReviews();
  const review = all.find((w) => w.week === week);
  if (!review) return <main className="wrap"><p className="lead" style={{ padding: "60px 0" }}>{t(lang).noPapers}</p></main>;
  return <WeeklyView lang={lang} review={review} others={all} />;
}
