import Link from "next/link";
import { LANGS } from "@/lib/types";
import { LANG_LABEL } from "@/lib/i18n";
import LangRedirect from "@/components/LangRedirect";

export default function Landing() {
  return (
    <main className="wrap narrow" style={{ padding: "18vh 20px" }}>
      <LangRedirect />
      <div className="eyebrow">Research Daily</div>
      <h1 className="page-title">Multilingual Research Digest</h1>
      <p className="lead">Discover the latest research, explained in your language.</p>
      <div className="filters" style={{ marginTop: 28 }}>
        {LANGS.map((l) => (
          <Link key={l} className="chip" href={`/${l}/`}>{LANG_LABEL[l]}</Link>
        ))}
      </div>
    </main>
  );
}
