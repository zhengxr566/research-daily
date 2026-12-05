import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getReviews } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";
import ReviewView, { ReviewEmpty } from "@/components/ReviewView";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  const latest = getReviews("weekly")[0];
  return { title: t(lang).nav.weekly, alternates: alternates(lang, "/weekly/"), robots: !latest || latest.demo ? { index: false, follow: true } : undefined };
}

export default async function Index({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const all = getReviews("weekly");
  if (!all.length) return <ReviewEmpty lang={lang} kind="weekly" />;
  return <ReviewView lang={lang} review={all[0]} others={all} />;
}
