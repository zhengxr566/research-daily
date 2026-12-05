import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import LangSwitch from "./LangSwitch";

export default function Header({ lang }: { lang: Lang }) {
  const d = t(lang);
  const base = `/${lang}`;
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href={`${base}/`} className="brand">Research<span>Daily</span></Link>
        <nav className="nav">
          <Link href={`${base}/`}>{d.nav.digest}</Link>
          <Link href={`${base}/weekly/`}>{d.nav.weekly}</Link>
          <Link href={`${base}/monthly/`}>{d.nav.monthly}</Link>
          <Link href={`${base}/yearly/`}>{d.nav.yearly}</Link>
          <Link href={`${base}/archive/`}>{d.nav.archive}</Link>
          <Link href={`${base}/search/`}>{d.nav.search}</Link>
          <Link href={`${base}/keywords/`}>{d.nav.keywords}</Link>
        </nav>
        <LangSwitch current={lang} />
      </div>
    </header>
  );
}
