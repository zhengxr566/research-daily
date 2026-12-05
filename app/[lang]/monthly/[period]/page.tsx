import type { Metadata } from "next";
import { LANGS, type Lang } from "@/lib/types";
import { getReviews } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import ReviewView, { ReviewEmpty } from "@/components/ReviewView";

export const dynamicParams = false;
export function generateStaticParams() {
  const periods = getReviews("monthly").map((r) => r.period);
  // static export needs at least one param set; a placeholder keeps the build green before the first review
  if (!periods.length) return LANGS.map((lang) => ({ lang, period: "none" }));
  return LANGS.flatMap((lang) => periods.map((period) => ({ lang, period })));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; period: string }> }): Promise<Metadata> {
  const { lang: l, period } = await params; const lang = l as Lang;
  const review = getReviews("monthly").find((r) => r.period === period);
  return {
    title: `${t(lang).nav.monthly} · ${period}`,
    alternates: alternates(lang, `/monthly/${period}/`),
    robots: !review || review.demo ? { index: false, follow: true } : undefined,
  };
}

export default async function PeriodPage({ params }: { params: Promise<{ lang: string; period: string }> }) {
  const { lang: l, period } = await params; const lang = l as Lang;
  const all = getReviews("monthly");
  const review = all.find((r) => r.period === period);
  if (!review) return <ReviewEmpty lang={lang} kind="monthly" />;
  return <ReviewView lang={lang} review={review} others={all} />;
}
