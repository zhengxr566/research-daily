"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGS, type Lang } from "@/lib/types";

const SHORT: Record<Lang, string> = { en: "EN", zh: "简", "zh-hant": "繁", ja: "日" };

/** Swap the first path segment so readers stay on the same page in another language. */
export default function LangSwitch({ current }: { current: Lang }) {
  const path = usePathname() || `/${current}/`;
  const rest = path.replace(/^\/[^/]+/, "") || "/";
  return (
    <div className="lang-switch">
      {LANGS.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest}`}
          className={l === current ? "active" : ""}
          hrefLang={l}
          onClick={() => { try { localStorage.setItem("rd-lang", l); } catch {} }}
        >
          {SHORT[l]}
        </Link>
      ))}
    </div>
  );
}
