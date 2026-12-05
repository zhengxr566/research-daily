import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getSiteConfig } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";

type Block = { h: string; p: string[] };

// Editorial policy in all four languages. Keep it factual: it describes what the pipeline actually does.
const COPY: Record<Lang, { intro: string; blocks: Block[]; editor: string; contact: string }> = {
  "en": {
    "intro": "Research Daily tracks one field — cities, transport and landscape. Every day it picks out the research hotspots in newly published papers and the social events in the news, and shows how the two connect. Content is in English, Simplified Chinese, Traditional Chinese and Japanese.",
    "blocks": [
      {
        "h": "Daily hotspots",
        "p": [
          "Every day we collect new papers from OpenAlex, Crossref (including the tables of contents of core urban, transport and landscape journals) and arXiv, remove duplicates, and keep papers that have an abstract and pass a relevance check. Candidates are ranked by journal impact (the venue's two-year mean citedness from OpenAlex).",
          "Papers that share a theme are grouped into 3–5 hotspots. Each paper gets a short summary (translated title, one-sentence summary and keywords) written from its title and abstract, not the full text."
        ]
      },
      {
        "h": "Social events",
        "p": [
          "Events come from public news searches (Google News) in English, Chinese and Japanese, with a focus on global, Chinese and Japanese news. We pick 3–5 events a day that matter for cities, transport or landscape, write our own short summary, and link each to the original report.",
          "Each event has a note on how it relates to research, and to the day's hotspots where there is a link. Always check the original report: our summaries can be incomplete."
        ]
      },
      {
        "h": "Weekly, monthly and yearly reviews",
        "p": [
          "Each week we summarise the hotspots and events, how they connect, and where research is missing (gaps). The monthly review is updated during the month, and the yearly review sums up the year."
        ]
      },
      {
        "h": "Accuracy and review",
        "p": [
          "Summaries and reviews are written with AI help and can contain errors. Pages checked by an editor against the original paper say so. Always read the original paper or report before citing or relying on anything here."
        ]
      },
      {
        "h": "Sources and rights",
        "p": [
          "Paper metadata comes from OpenAlex, Crossref and arXiv; news links come from Google News search results. Copyright in papers and news reports belongs to their authors and publishers; we publish only our own summaries and link to the source."
        ]
      }
    ],
    "editor": "Editor",
    "contact": "Contact & corrections"
  },
  "zh": {
    "intro": "Research Daily 专注于一个领域：城市、交通与景观。每天从新发表的论文中提炼研究热点，从新闻中挑选社会事件，并说明两者之间的关联。内容提供英文、简体中文、繁体中文和日文四种语言。",
    "blocks": [
      {
        "h": "每日研究热点",
        "p": [
          "每天从 OpenAlex、Crossref（包括城市、交通、景观领域核心期刊的目录）和 arXiv 收集新论文，去重后保留有摘要并通过相关性检查的论文，再按期刊影响力（OpenAlex 提供的期刊两年平均被引）排序。",
          "主题相近的论文被归纳为 3–5 个研究热点。每篇论文附有简短摘要（标题译文、一句话总结和关键词），依据标题和摘要撰写，而非全文。"
        ]
      },
      {
        "h": "社会事件",
        "p": [
          "事件来自公开新闻搜索（Google News）的英文、中文和日文结果，重点关注全球、中国和日本的新闻。每天挑选 3–5 个与城市、交通或景观相关的事件，由本站撰写简短摘要，并链接到原始报道。",
          "每个事件都附有与研究的关联说明，如与当天的研究热点相关也会标出。摘要可能不完整，请以原始报道为准。"
        ]
      },
      {
        "h": "周报、月报与年报",
        "p": [
          "每周汇总研究热点与社会事件，分析两者的关联，并指出研究空白；月报在当月内持续更新，年报总结全年。"
        ]
      },
      {
        "h": "准确性与审核",
        "p": [
          "摘要和综述借助 AI 撰写，可能存在错误。经编者对照原文审核的页面会注明。引用或使用任何内容前，请务必阅读原始论文或报道。"
        ]
      },
      {
        "h": "数据来源与版权",
        "p": [
          "论文元数据来自 OpenAlex、Crossref 和 arXiv，新闻链接来自 Google News 搜索结果。论文与新闻报道的版权归作者及出版方所有；本站仅发布原创摘要并链接至原文。"
        ]
      }
    ],
    "editor": "编者",
    "contact": "联系与勘误"
  },
  "zh-hant": {
    "intro": "Research Daily 專注於一個領域：城市、交通與景觀。每天從新發表的論文中提煉研究熱點，從新聞中挑選社會事件，並說明兩者之間的關聯。內容提供英文、簡體中文、繁體中文和日文四種語言。",
    "blocks": [
      {
        "h": "每日研究熱點",
        "p": [
          "每天從 OpenAlex、Crossref（包括城市、交通、景觀領域核心期刊的目錄）和 arXiv 收集新論文，去重後保留有摘要並通過相關性檢查的論文，再按期刊影響力（OpenAlex 提供的期刊兩年平均被引）排序。",
          "主題相近的論文被歸納為 3–5 個研究熱點。每篇論文附有簡短摘要（標題譯文、一句話總結和關鍵詞），依據標題和摘要撰寫，而非全文。"
        ]
      },
      {
        "h": "社會事件",
        "p": [
          "事件來自公開新聞搜尋（Google News）的英文、中文和日文結果，重點關注全球、中國和日本的新聞。每天挑選 3–5 個與城市、交通或景觀相關的事件，由本站撰寫簡短摘要，並連結到原始報導。",
          "每個事件都附有與研究的關聯說明，如與當天的研究熱點相關也會標出。摘要可能不完整，請以原始報導為準。"
        ]
      },
      {
        "h": "週報、月報與年報",
        "p": [
          "每週彙整研究熱點與社會事件，分析兩者的關聯，並指出研究缺口；月報在當月內持續更新，年報總結全年。"
        ]
      },
      {
        "h": "準確性與審核",
        "p": [
          "摘要和綜述借助 AI 撰寫，可能存在錯誤。經編者對照原文審核的頁面會註明。引用或使用任何內容前，請務必閱讀原始論文或報導。"
        ]
      },
      {
        "h": "資料來源與版權",
        "p": [
          "論文元資料來自 OpenAlex、Crossref 和 arXiv，新聞連結來自 Google News 搜尋結果。論文與新聞報導的版權歸作者及出版方所有；本站僅發布原創摘要並連結至原文。"
        ]
      }
    ],
    "editor": "編者",
    "contact": "聯絡與勘誤"
  },
  "ja": {
    "intro": "Research Daily は都市・交通・景観という一つの分野に焦点を当てています。毎日、新たに出版された論文から研究ホットスポットを抽出し、ニュースから社会の出来事を選び、両者の関係を示します。英語・簡体字中国語・繁体字中国語・日本語の4言語で提供しています。",
    "blocks": [
      {
        "h": "毎日の研究ホットスポット",
        "p": [
          "毎日、OpenAlex、Crossref（都市・交通・景観分野の主要ジャーナルの目次を含む）、arXiv から新しい論文を収集し、重複を除いたうえで、要旨があり関連性チェックを通過した論文を残します。候補はジャーナルの影響力（OpenAlex による掲載誌の2年平均被引用数）で順位付けします。",
          "テーマの近い論文を3～5件の研究ホットスポットにまとめます。各論文には、タイトルと要旨（全文ではありません）に基づく短い要約（タイトルの訳、一文の要約、キーワード）を付けています。"
        ]
      },
      {
        "h": "社会の出来事",
        "p": [
          "出来事は公開ニュース検索（Google News）の英語・中国語・日本語の結果から、世界・中国・日本のニュースを中心に選びます。都市・交通・景観に関わる出来事を毎日3～5件選び、本サイトが短い要約を書き、元の報道にリンクします。",
          "各出来事には研究との関係を記し、その日のホットスポットと関連する場合は示します。要約は不完全な場合があるため、必ず元の報道をご確認ください。"
        ]
      },
      {
        "h": "週報・月報・年報",
        "p": [
          "毎週、研究ホットスポットと社会の出来事、その関係、そして研究の空白をまとめます。月報は月の間に随時更新し、年報で一年を総括します。"
        ]
      },
      {
        "h": "正確性とレビュー",
        "p": [
          "要約やレビューは AI の支援を受けて作成しており、誤りを含む可能性があります。編集者が原文と照合したページにはその旨を表示します。引用や利用の前に、必ず元の論文や報道をお読みください。"
        ]
      },
      {
        "h": "情報源と権利",
        "p": [
          "論文のメタデータは OpenAlex、Crossref、arXiv から、ニュースのリンクは Google News の検索結果から取得しています。論文とニュース報道の著作権は著者および出版社に帰属します。本サイトは独自の要約のみを掲載し、元の情報源にリンクしています。"
        ]
      }
    ],
    "editor": "編集者",
    "contact": "連絡先・訂正"
  }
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
