import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getSiteConfig } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";

type Block = { h: string; p: string[] };

// Editorial policy in all four languages. Keep it factual: it describes what the pipeline actually does.
const COPY: Record<Lang, { intro: string; blocks: Block[]; editor: string; contact: string }> = {
  en: {
    intro:
      "Research Daily is a daily digest of newly published research papers in urban planning, transportation, geospatial science and AI, with structured summaries in English, Simplified Chinese, Traditional Chinese and Japanese.",
    blocks: [
      {
        h: "How papers are selected",
        p: [
          "Every day we collect new papers from OpenAlex, Crossref (including the tables of contents of core journals in each field) and arXiv, and remove duplicates by DOI, arXiv ID and title.",
          "A paper must have an abstract and pass a keyword relevance check for the topic. Candidates are then ranked by journal impact (the venue's two-year mean citedness from OpenAlex), and the top papers for each topic are kept.",
        ],
      },
      {
        h: "How summaries are written",
        p: [
          "Each summary is written by an AI model from the paper's title, abstract and bibliographic data — not the full text. It follows a fixed template: background, objective, methodology, main findings, contributions, limitations and commentary.",
          "The model is instructed not to invent numbers or claims. Limitations that the authors did not state are marked “Likely:”. The English analysis is written first; the other languages are faithful translations of it. The model used is shown on every paper page.",
        ],
      },
      {
        h: "Human review",
        p: [
          "Pages checked by an editor against the original paper show “Checked against the paper by …”, and may include an editor's note. Pages without that mark are AI-generated and have not been checked yet.",
          "Summaries can contain errors. Always read the original paper — every page links to it via DOI — before citing or relying on any finding.",
        ],
      },
      {
        h: "Sources and rights",
        p: [
          "Bibliographic metadata comes from OpenAlex, Crossref and arXiv. Copyright in the papers belongs to their authors and publishers; we publish only original summaries and link to the source.",
        ],
      },
    ],
    editor: "Editor",
    contact: "Contact & corrections",
  },
  zh: {
    intro: "Research Daily 每天整理城市规划、交通、地理空间与人工智能领域的最新论文，并提供英文、简体中文、繁体中文、日文四种语言的结构化摘要。",
    blocks: [
      {
        h: "论文如何筛选",
        p: [
          "每天从 OpenAlex、Crossref（包括各领域核心期刊的目录）和 arXiv 收集新论文，并按 DOI、arXiv 编号和标题去重。",
          "论文必须有摘要，并通过该领域的关键词相关性检查；之后按期刊影响力（OpenAlex 提供的期刊两年平均被引）排序，每个领域保留排名靠前的论文。",
        ],
      },
      {
        h: "摘要如何生成",
        p: [
          "每篇解读由 AI 模型根据论文的标题、摘要和书目信息撰写，而非全文。内容按固定模板：研究背景、研究目的、研究方法、主要发现、学术贡献、研究局限与 AI 点评。",
          "模型被要求不得编造数据或结论；作者未明确说明的局限会标注“Likely:”（推测）。先生成英文解读，其他语言为忠实翻译。每篇论文页面都注明所用模型。",
        ],
      },
      {
        h: "人工审核",
        p: [
          "经编者对照原文审核的页面会显示“已对照原文审核”，并可能附有编者按；没有该标记的页面为 AI 生成，尚未经人工审核。",
          "摘要可能存在错误。引用或使用任何结论前，请务必阅读原文——每个页面都通过 DOI 链接到原文。",
        ],
      },
      {
        h: "数据来源与版权",
        p: ["书目元数据来自 OpenAlex、Crossref 和 arXiv。论文版权归作者及出版方所有；本站仅发布原创解读并链接至原文。"],
      },
    ],
    editor: "编者",
    contact: "联系与勘误",
  },
  "zh-hant": {
    intro: "Research Daily 每天整理城市規劃、交通、地理空間與人工智慧領域的最新論文，並提供英文、簡體中文、繁體中文、日文四種語言的結構化摘要。",
    blocks: [
      {
        h: "論文如何篩選",
        p: [
          "每天從 OpenAlex、Crossref（包括各領域核心期刊的目錄）和 arXiv 收集新論文，並依 DOI、arXiv 編號和標題去重。",
          "論文必須有摘要，並通過該領域的關鍵詞相關性檢查；之後依期刊影響力（OpenAlex 提供的期刊兩年平均被引）排序，每個領域保留排名靠前的論文。",
        ],
      },
      {
        h: "摘要如何生成",
        p: [
          "每篇解讀由 AI 模型根據論文的標題、摘要和書目資訊撰寫，而非全文。內容依固定範本：研究背景、研究目的、研究方法、主要發現、學術貢獻、研究局限與 AI 點評。",
          "模型被要求不得捏造數據或結論；作者未明確說明的局限會標註「Likely:」（推測）。先產生英文解讀，其他語言為忠實翻譯。每篇論文頁面都註明所用模型。",
        ],
      },
      {
        h: "人工審核",
        p: [
          "經編者對照原文審核的頁面會顯示「已對照原文審核」，並可能附有編者按；沒有該標記的頁面為 AI 生成，尚未經人工審核。",
          "摘要可能有誤。引用或使用任何結論前，請務必閱讀原文——每個頁面都透過 DOI 連結至原文。",
        ],
      },
      {
        h: "資料來源與版權",
        p: ["書目後設資料來自 OpenAlex、Crossref 和 arXiv。論文版權歸作者及出版方所有；本站僅發布原創解讀並連結至原文。"],
      },
    ],
    editor: "編者",
    contact: "聯絡與勘誤",
  },
  ja: {
    intro: "Research Daily は、都市計画・交通・地理空間・AI 分野の新着論文を毎日まとめ、英語・簡体字中国語・繁体字中国語・日本語の4言語で構造化要約を提供するサイトです。",
    blocks: [
      {
        h: "論文の選定方法",
        p: [
          "毎日 OpenAlex、Crossref（各分野の主要ジャーナルの目次を含む）、arXiv から新着論文を収集し、DOI・arXiv ID・タイトルで重複を除去します。",
          "抄録があり、分野ごとのキーワード関連性チェックを通過した論文を、ジャーナルの影響力（OpenAlex による掲載誌の2年平均被引用数）で順位付けし、各分野の上位論文を掲載します。",
        ],
      },
      {
        h: "要約の作成方法",
        p: [
          "各要約は、論文のタイトル・抄録・書誌情報（全文ではありません）をもとに AI モデルが作成します。研究背景、目的、手法、主な知見、貢献、限界、AI コメントという固定テンプレートに従います。",
          "モデルには数値や主張を創作しないよう指示しており、著者が明記していない限界には「Likely:」（推定）と表示します。英語の分析を先に作成し、他の言語はその忠実な翻訳です。使用モデルは各論文ページに記載しています。",
        ],
      },
      {
        h: "人による確認",
        p: [
          "編集者が原著論文と照合したページには「原著論文と照合済み」と表示され、編集者コメントが付くことがあります。表示のないページは AI 生成で、まだ確認されていません。",
          "要約には誤りが含まれる可能性があります。引用や利用の前に、必ず原著論文（各ページから DOI でリンク）をご確認ください。",
        ],
      },
      {
        h: "出典と権利",
        p: ["書誌メタデータは OpenAlex、Crossref、arXiv から取得しています。論文の著作権は著者および出版社に帰属し、本サイトは独自の要約と原著へのリンクのみを掲載します。"],
      },
    ],
    editor: "編集者",
    contact: "お問い合わせ・訂正",
  },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { title: t(lang).about, description: COPY[lang].intro, alternates: alternates(lang, "/about/") };
}

export default async function About({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const c = COPY[lang];
  const site = getSiteConfig();
  const bio = site.editor.bio[lang] ?? site.editor.bio.en;
  return (
    <main className="wrap narrow">
      <section className="hero">
        <h1 className="page-title">{t(lang).about}</h1>
        <p className="lead">{c.intro}</p>
      </section>
      {c.blocks.map((b) => (
        <section key={b.h} className="analysis-section">
          <h2>{b.h}</h2>
          {b.p.map((x, i) => <p key={i}>{x}</p>)}
        </section>
      ))}
      {site.editor.name && (
        <section className="analysis-section">
          <h2>{c.editor}</h2>
          <p>
            {site.editor.url ? <a href={site.editor.url} rel="author noopener" target="_blank">{site.editor.name}</a> : site.editor.name}
            {bio && <> — {bio}</>}
          </p>
        </section>
      )}
      {site.contact && (
        <section className="analysis-section">
          <h2>{c.contact}</h2>
          <p>{site.contact.includes("@") ? <a href={`mailto:${site.contact}`}>{site.contact}</a> : site.contact}</p>
        </section>
      )}
    </main>
  );
}
