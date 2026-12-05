import "../globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LANGS, type Lang } from "@/lib/types";
import { HREFLANG, t } from "@/lib/i18n";
import { isLang, OG_IMAGE, SITE_URL } from "@/lib/site";
import Header from "@/components/Header";

export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  const d = t(lang as Lang);
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${d.siteName} — ${d.todaysDigest}`, template: `%s · ${d.siteName}` },
    description: d.tagline,
    openGraph: { siteName: d.siteName, type: "website", images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
    alternates: { types: { "application/rss+xml": `${SITE_URL}/${lang}/feed.xml` } },
  };
}

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = t(lang);
  return (
    <html lang={HREFLANG[lang]} className={inter.variable}>
      <body>
        <Header lang={lang} />
        {children}
        <footer className="site-footer">
          <div className="wrap">
            <span>{d.siteName} · {d.footer}</span>
            <span>
              <a href={`/${lang}/method/`}>{d.method}</a>
              {" · "}
              <a href={`/${lang}/about/`}>{d.about}</a>
              {" · "}
              <a href={`/${lang}/feed.xml`}>{d.rss}</a>
            </span>
            <span>{d.aiNotice}</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
