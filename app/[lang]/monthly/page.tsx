import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getReviews } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import ReviewView, { ReviewEmpty } from "@/components/ReviewView";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  const latest = getReviews("monthly")[0];
  return { title: t(lang).nav.monthly, alternates: alternates(lang, "/monthly/"), robots: !latest || latest.demo ? { index: false, follow: true } : undefined };
}

export default async function Index({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const all = getReviews("monthly");
  if (!all.length) return <ReviewEmpty lang={lang} kind="monthly" />;
  return <ReviewView lang={lang} review={all[0]} others={all} />;
}
