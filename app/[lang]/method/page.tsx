import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { getDailyReports, getThemes } from "@/lib/data";
import { alternates } from "@/lib/site";
import { t } from "@/lib/i18n";

type Block = { h: string; p: string[]; list?: string[] };

// Definitions and selection rules in all four languages. Keep this in step with pipeline/news.py,
// pipeline/run_daily.py and pipeline/import_daily.py: it describes what they actually do.
const COPY: Record<Lang, {
  intro: string;
  vocab: Block;
  table: { theme: string; why: string; keywords: string; searched: string };
  research: Block;
  social: Block;
  coverage: { h: string; p: string; none: string; rows: [string, string, string, string, string, string]; theme: string; stories: string; papers: string; failed: string };
  limits: Block;
}> = {
  en: {
    intro: "What counts as a hotspot, which keywords are searched and why, and what the daily collection can miss. Everything on the site follows these rules.",
    vocab: {
      h: "Controlled keyword vocabulary",
      p: [
        "The field is fixed to cities, transport and landscape, and inside it to the 11 themes and 33 keywords below. The same list filters papers (relevance check) and drives the news searches, so research and social hotspots are measured against the same scope and can be compared day by day.",
        "A theme is included when it is (1) a recognised research area with its own journals or regular papers, (2) regularly in the news in China, Japan or globally, and (3) concrete enough to search: the keyword names a thing or event (metro, flood, bike lane), not a broad idea such as \"sustainability\". Broad terms are left out because they return mostly off-topic news and would make the counts meaningless.",
        "Keywords that fall outside the list are not tracked, even when they are in the news. The list is reviewed when a recurring topic is missed; changes are noted in the changelog of the repository.",
      ],
    },
    table: { theme: "Theme", why: "Why it is included", keywords: "Keywords", searched: "first term in each language = news search term" },
    research: {
      h: "Research hotspot",
      p: ["A research hotspot is a group of the day's new papers that share a theme from the vocabulary."],
      list: [
        "Papers: published in the last 3 days, found in OpenAlex, Crossref (including core journals' tables of contents) or arXiv, with an abstract, and passing the vocabulary relevance check.",
        "Selection: up to 12 papers a day, ranked by journal impact (the venue's two-year mean citedness).",
        "Hotspot: 2 or more of those papers with a theme in common. Usually 3–5 per day, ordered by number of papers. A paper that fits no group is listed only under the day's papers.",
      ],
    },
    social: {
      h: "Social hotspot",
      p: ["A social hotspot is a news story that meets all of S1–S3. Stories are groups of headlines about the same event (same language), and the number of outlets is counted per story."],
      list: [
        "S1 — In scope: found by a vocabulary search and about cities, transport or landscape (crime or business news that only mentions a keyword is excluded).",
        "S2 — Recent: published in the last 48 hours.",
        "S3 — Significant: at least one of (a) reported by 2 or more outlets; (b) multiple deaths, or a major disaster (a routine single-victim crash does not count); (c) a government policy or plan, or the opening or launch of major infrastructure or services.",
        "Selection: every story meeting (b) is included; then stories meeting (c) with 2+ outlets; the rest are ranked by number of outlets. A story already listed on an earlier day is repeated only with a new development. Usually 3–6 per day. Each event shows its outlet count and the criteria it meets.",
      ],
    },
    coverage: {
      h: "Coverage of the latest day",
      p: "What was searched and found, so gaps are visible. Stories per theme count news stories found by that theme's keywords; papers per theme count papers in that day's hotspots.",
      none: "No coverage recorded yet.",
      rows: ["News searches", "News items", "Stories", "Stories with 2+ outlets", "On-topic papers found", "Papers selected"],
      theme: "Theme", stories: "Stories", papers: "Papers", failed: "Searches that failed",
    },
    limits: {
      h: "Limitations",
      p: ["Read the counts as indicators, not complete measurements."],
      list: [
        "News comes from Google News search, which has its own ranking and source bias, and covers English (global), Chinese (mainland China edition) and Japanese (Japan edition) only.",
        "Each search covers the last 24 hours and keeps the top 10 results, so smaller stories can be missed.",
        "Grouping headlines into stories is approximate. Outlet counts are a lower bound, and syndicated wire copies (for example Kyodo or Xinhua reprints) count as separate outlets.",
        "Summaries are written from headlines and abstracts, not full texts. Always check the original report or paper.",
      ],
    },
  },
  zh: {
    intro: "什么算热点、检索哪些关键词及原因、每日收集可能遗漏什么。本站所有内容都按以下规则选取。",
    vocab: {
      h: "受控关键词表",
      p: [
        "领域限定为城市、交通与景观，并进一步限定为下列 11 个主题、33 个关键词。论文的相关性筛选和新闻检索使用同一份词表，因此研究热点与社会热点在同一范围内统计，可以逐日比较。",
        "主题纳入的条件：（1）是有专门期刊或稳定论文产出的研究领域；（2）在中国、日本或全球新闻中经常出现；（3）足够具体、可以检索——关键词指向具体事物或事件（地铁、洪水、自行车道），而不是“可持续发展”这类宽泛概念。宽泛词会带回大量无关新闻，使统计失去意义，因此不采用。",
        "词表以外的话题即使上了新闻也不追踪。如发现反复遗漏的话题，会修订词表，并在代码仓库的更新记录中说明。",
      ],
    },
    table: { theme: "主题", why: "纳入理由", keywords: "关键词", searched: "各语言第一个词为新闻检索词" },
    research: {
      h: "研究热点",
      p: ["研究热点是当天新论文中属于词表同一主题的一组论文。"],
      list: [
        "论文范围：近 3 天发表，来自 OpenAlex、Crossref（含核心期刊目录）或 arXiv，有摘要，并通过词表相关性检查。",
        "筛选：每天最多 12 篇，按期刊影响力（期刊两年平均被引）排序。",
        "热点：上述论文中有 2 篇及以上属于同一主题即构成热点。通常每天 3–5 个，按论文数排序。无法归组的论文只列在当天论文中。",
      ],
    },
    social: {
      h: "社会热点",
      p: ["社会热点是同时满足 S1–S3 的新闻事件。同一事件（同一语言）的多条标题归为一个事件，并按事件统计报道媒体数。"],
      list: [
        "S1 相关：由词表检索得到，且与城市、交通或景观有关（只是提到关键词的刑事或商业新闻不算）。",
        "S2 时效：48 小时内发布。",
        "S3 重要性：至少满足其一——（a）2 家及以上媒体报道；（b）多人死亡或重大灾害（常见的单人交通事故不算）；（c）政府政策或规划，或重大基础设施、服务的开通或启动。",
        "选取：满足（b）的事件全部收录；其次是满足（c）且有 2 家以上媒体报道的事件；其余按媒体数排序。前几天已收录的事件，除非有新进展，不重复收录。通常每天 3–6 个。每个事件标注媒体数和所满足的条件。",
      ],
    },
    coverage: {
      h: "最新一天的覆盖情况",
      p: "列出检索了什么、找到了什么，便于看出遗漏。各主题的“事件”为该主题关键词检索到的新闻事件数；“论文”为当天研究热点中属于该主题的论文数。",
      none: "暂无覆盖记录。",
      rows: ["新闻检索次数", "新闻条目", "事件（归并后）", "2 家以上媒体报道的事件", "符合范围的论文", "入选论文"],
      theme: "主题", stories: "事件", papers: "论文", failed: "失败的检索",
    },
    limits: {
      h: "局限",
      p: ["请把这些数字视为指标，而非完整测量。"],
      list: [
        "新闻来自 Google News 检索，有其自身的排序和来源偏差，且只覆盖英文（全球版）、中文（中国大陆版）和日文（日本版）。",
        "每次检索只覆盖近 24 小时并保留前 10 条结果，较小的事件可能被遗漏。",
        "标题归并为事件是近似的。媒体数是下限，通讯社稿件的转载（如共同社、新华社）会被计为不同媒体。",
        "摘要依据标题和论文摘要撰写，而非全文。请务必查阅原始报道或论文。",
      ],
    },
  },
  "zh-hant": {
    intro: "什麼算熱點、檢索哪些關鍵詞及原因、每日收集可能遺漏什麼。本站所有內容都按以下規則選取。",
    vocab: {
      h: "受控關鍵詞表",
      p: [
        "領域限定為城市、交通與景觀，並進一步限定為下列 11 個主題、33 個關鍵詞。論文的相關性篩選和新聞檢索使用同一份詞表，因此研究熱點與社會熱點在同一範圍內統計，可以逐日比較。",
        "主題納入的條件：（1）是有專門期刊或穩定論文產出的研究領域；（2）在中國、日本或全球新聞中經常出現；（3）足夠具體、可以檢索——關鍵詞指向具體事物或事件（地鐵、洪水、自行車道），而不是「永續發展」這類寬泛概念。寬泛詞會帶回大量無關新聞，使統計失去意義，因此不採用。",
        "詞表以外的話題即使上了新聞也不追蹤。如發現反覆遺漏的話題，會修訂詞表，並在程式碼倉庫的更新記錄中說明。",
      ],
    },
    table: { theme: "主題", why: "納入理由", keywords: "關鍵詞", searched: "各語言第一個詞為新聞檢索詞" },
    research: {
      h: "研究熱點",
      p: ["研究熱點是當天新論文中屬於詞表同一主題的一組論文。"],
      list: [
        "論文範圍：近 3 天發表，來自 OpenAlex、Crossref（含核心期刊目錄）或 arXiv，有摘要，並通過詞表相關性檢查。",
        "篩選：每天最多 12 篇，按期刊影響力（期刊兩年平均被引）排序。",
        "熱點：上述論文中有 2 篇及以上屬於同一主題即構成熱點。通常每天 3–5 個，按論文數排序。無法歸組的論文只列在當天論文中。",
      ],
    },
    social: {
      h: "社會熱點",
      p: ["社會熱點是同時滿足 S1–S3 的新聞事件。同一事件（同一語言）的多條標題歸為一個事件，並按事件統計報導媒體數。"],
      list: [
        "S1 相關：由詞表檢索得到，且與城市、交通或景觀有關（只是提到關鍵詞的刑事或商業新聞不算）。",
        "S2 時效：48 小時內發布。",
        "S3 重要性：至少滿足其一——（a）2 家及以上媒體報導；（b）多人死亡或重大災害（常見的單人交通事故不算）；（c）政府政策或規劃，或重大基礎設施、服務的開通或啟動。",
        "選取：滿足（b）的事件全部收錄；其次是滿足（c）且有 2 家以上媒體報導的事件；其餘按媒體數排序。前幾天已收錄的事件，除非有新進展，不重複收錄。通常每天 3–6 個。每個事件標註媒體數和所滿足的條件。",
      ],
    },
    coverage: {
      h: "最新一天的覆蓋情況",
      p: "列出檢索了什麼、找到了什麼，便於看出遺漏。各主題的「事件」為該主題關鍵詞檢索到的新聞事件數；「論文」為當天研究熱點中屬於該主題的論文數。",
      none: "暫無覆蓋記錄。",
      rows: ["新聞檢索次數", "新聞條目", "事件（歸併後）", "2 家以上媒體報導的事件", "符合範圍的論文", "入選論文"],
      theme: "主題", stories: "事件", papers: "論文", failed: "失敗的檢索",
    },
    limits: {
      h: "局限",
      p: ["請把這些數字視為指標，而非完整測量。"],
      list: [
        "新聞來自 Google News 檢索，有其自身的排序和來源偏差，且只覆蓋英文（全球版）、中文（中國大陸版）和日文（日本版）。",
        "每次檢索只覆蓋近 24 小時並保留前 10 條結果，較小的事件可能被遺漏。",
        "標題歸併為事件是近似的。媒體數是下限，通訊社稿件的轉載（如共同社、新華社）會被計為不同媒體。",
        "摘要依據標題和論文摘要撰寫，而非全文。請務必查閱原始報導或論文。",
      ],
    },
  },
  ja: {
    intro: "何をホットスポットとするか、どのキーワードをなぜ検索するか、毎日の収集で何が漏れうるか。サイトの内容はすべてこのルールに従って選んでいます。",
    vocab: {
      h: "統制キーワード表",
      p: [
        "対象分野は都市・交通・景観に固定し、その中でも以下の11テーマ・33キーワードに限定しています。論文の関連性チェックとニュース検索に同じ表を使うため、研究と社会のホットスポットを同じ範囲で数え、日ごとに比較できます。",
        "テーマに含める条件は、(1) 専門誌や継続的な論文がある研究分野であること、(2) 中国・日本・世界のニュースに定期的に登場すること、(3) 検索できるほど具体的であること——キーワードは「地下鉄」「洪水」「自転車レーン」のような具体的な物や出来事を指し、「持続可能性」のような広い概念は含めません。広い語は無関係なニュースを大量に拾い、件数の意味がなくなるためです。",
        "表にない話題は、ニュースになっていても追跡しません。繰り返し漏れる話題が見つかれば表を見直し、リポジトリの変更履歴に記録します。",
      ],
    },
    table: { theme: "テーマ", why: "含める理由", keywords: "キーワード", searched: "各言語の最初の語がニュース検索語" },
    research: {
      h: "研究のホットスポット",
      p: ["研究のホットスポットとは、その日の新しい論文のうち、キーワード表の同じテーマに属する論文のまとまりです。"],
      list: [
        "対象論文：直近3日以内に公開され、OpenAlex・Crossref（主要誌の目次を含む）・arXiv で見つかり、抄録があり、キーワード表による関連性チェックを通過したもの。",
        "選定：1日最大12本、掲載誌のインパクト（2年間の平均被引用数）順。",
        "ホットスポット：上記のうち2本以上が同じテーマを共有するもの。通常1日3〜5件、論文数順。どのまとまりにも入らない論文は、その日の論文一覧にのみ載せます。",
      ],
    },
    social: {
      h: "社会のホットスポット",
      p: ["社会のホットスポットとは、S1〜S3をすべて満たすニュースです。同じ出来事（同じ言語）の見出しを1件にまとめ、報じた媒体数を数えます。"],
      list: [
        "S1 対象範囲：キーワード検索で見つかり、都市・交通・景観に関わること（キーワードに触れるだけの事件・企業ニュースは除外）。",
        "S2 新しさ：48時間以内に公開。",
        "S3 重要性：次のいずれか——(a) 2つ以上の媒体が報道、(b) 複数の死者や大規模災害（よくある1人の交通事故は含めない）、(c) 政府の政策・計画、または大型インフラ・サービスの開業や開始。",
        "選定：(b) を満たすものはすべて掲載し、次に (c) を満たし2媒体以上が報じたもの、残りは媒体数順。前日までに掲載した出来事は、新たな展開がない限り再掲しません。通常1日3〜6件。各出来事に媒体数と満たした条件を表示します。",
      ],
    },
    coverage: {
      h: "最新日の収集範囲",
      p: "何を検索し何が見つかったかを示し、漏れを見えるようにします。テーマ別の「ニュース」はそのテーマのキーワードで見つかったニュース件数、「論文」はその日の研究ホットスポットに含まれる論文数です。",
      none: "まだ記録がありません。",
      rows: ["ニュース検索数", "ニュース記事", "出来事（まとめた後）", "2媒体以上が報じた出来事", "対象範囲の論文", "選定した論文"],
      theme: "テーマ", stories: "ニュース", papers: "論文", failed: "失敗した検索",
    },
    limits: {
      h: "限界",
      p: ["件数は完全な測定ではなく、目安として読んでください。"],
      list: [
        "ニュースは Google News 検索によるもので、独自の順位付けや媒体の偏りがあり、英語（グローバル版）・中国語（中国本土版）・日本語（日本版）のみが対象です。",
        "各検索は直近24時間・上位10件のみのため、小さな出来事は漏れることがあります。",
        "見出しのまとめは近似的です。媒体数は下限で、通信社配信の転載（共同通信や新華社など）は別の媒体として数えられます。",
        "要約は見出しと抄録から書いており、全文ではありません。必ず元の記事や論文を確認してください。",
      ],
    },
  },
};

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params; const lang = l as Lang;
  return { title: t(lang).method, description: COPY[lang].intro, alternates: alternates(lang, "/method/") };
}

function Section({ b, id }: { b: Block; id?: string }) {
  return (
    <section className="analysis-section" id={id}>
      <h2>{b.h}</h2>
      {b.p.map((x, i) => <p key={i}>{x}</p>)}
      {b.list && <ul className="method-list">{b.list.map((x, i) => <li key={i}>{x}</li>)}</ul>}
    </section>
  );
}

export default async function Method({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  const c = COPY[lang];
  const themes = getThemes();
  const latest = getDailyReports().find((r) => r.coverage);
  const cov = latest?.coverage;
  const fmt = (n: number | undefined) => (n ?? 0).toLocaleString(lang === "en" ? "en-US" : lang);
  return (
    <main className="wrap narrow">
      <section className="hero">
        <h1 className="page-title">{t(lang).method}</h1>
        <p className="lead">{c.intro}</p>
      </section>

      <Section b={c.vocab} id="vocabulary" />
      <div className="method-table-wrap">
        <table className="method-table">
          <thead>
            <tr><th>{c.table.theme}</th><th>{c.table.why}</th><th>{c.table.keywords} <span className="muted">({c.table.searched})</span></th></tr>
          </thead>
          <tbody>
            {themes.map((th) => (
              <tr key={th.slug}>
                <th scope="row">{th.name[lang]}</th>
                <td>{th.why?.[lang]}</td>
                <td>
                  <ul className="kw-cells">
                    {(th.keywords ?? []).map((kw) => (
                      <li key={kw.id}>
                        <span>{kw[lang].join(" · ")}</span>
                        {lang !== "en" && <span className="muted"> — {kw.en.join(", ")}</span>}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Section b={c.research} id="research-hotspot" />
      <Section b={c.social} id="social-hotspot" />

      <section className="analysis-section" id="coverage">
        <h2>{c.coverage.h}{latest && <span className="muted"> · <a href={`/${lang}/date/${latest.date}/`}>{latest.date}</a></span>}</h2>
        <p>{c.coverage.p}</p>
        {!cov ? <p className="muted">{c.coverage.none}</p> : (
          <>
            <dl className="cov-kpis">
              {[cov.queries, cov.items, cov.stories, cov.multi_outlet_stories, cov.papers_candidates, cov.papers_selected].map((v, i) => (
                <div key={i}><dt>{c.coverage.rows[i]}</dt><dd>{fmt(v)}</dd></div>
              ))}
            </dl>
            <div className="method-table-wrap">
              <table className="method-table compact">
                <thead><tr><th>{c.coverage.theme}</th><th className="num">{c.coverage.stories}</th><th className="num">{c.coverage.papers}</th></tr></thead>
                <tbody>
                  {themes.map((th) => (
                    <tr key={th.slug}>
                      <th scope="row">{th.name[lang]}</th>
                      <td className="num">{fmt(cov.by_theme[th.slug]?.stories)}</td>
                      <td className="num">{fmt(cov.by_theme[th.slug]?.papers)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!!cov.failed?.length && <p className="muted">{c.coverage.failed}: {cov.failed.join(", ")}</p>}
          </>
        )}
      </section>

      <Section b={c.limits} id="limitations" />
    </main>
  );
}
