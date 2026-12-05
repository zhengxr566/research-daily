import Link from "next/link";
import type { Lang } from "@/lib/types";
import { t } from "@/lib/i18n";
import LangSwitch from "./LangSwitch";
import NavLinks from "./NavLinks";

export default function Header({ lang }: { lang: Lang }) {
  const d = t(lang);
  const base = `/${lang}`;
  const items = [
    { href: "/", label: d.nav.digest },
    { href: "/weekly/", label: d.nav.weekly },
    { href: "/monthly/", label: d.nav.monthly },
    { href: "/yearly/", label: d.nav.yearly },
    { href: "/insights/", label: d.nav.insights },
    { href: "/archive/", label: d.nav.archive },
    { href: "/search/", label: d.nav.search },
    { href: "/keywords/", label: d.nav.keywords },
  ];
  return (
    <header className="site-header">
      <div className="wrap">
        <Link href={`${base}/`} className="brand">
          Research<span>Daily</span>
        </Link>
        <NavLinks base={base} items={items} />
        <LangSwitch current={lang} />
      </div>
    </header>
  );
}
