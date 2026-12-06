# Research Daily · 城市·交通·景观 研究热点与社会事件

专注城市、交通、景观一个领域：每天从新论文中提炼研究热点、从新闻中挑选社会事件并说明两者的关联；每周总结热点、事件、关联与研究空白，月报在当月持续更新，年报总结全年。English / 简体中文 / 繁體中文 / 日本語 四语，发布为静态网站。

> **当前状态：手动模式。** `.github/workflows/daily.yml` 的定时触发已注释掉（未配置 `ANTHROPIC_API_KEY`）。每日内容在 Claude Code 会话中按“手动模式”生成并推送，Vercel 自动上线。恢复自动运行：在 GitHub 仓库 Secrets 添加 `ANTHROPIC_API_KEY`，再取消注释 `schedule:` 那几行。

线上地址：https://research-daily-xi.vercel.app

## 架构

```
GitHub Actions（每天 21:30 UTC = 东亚早上）
  └─ pipeline/run_daily.py
       ① 采集   sources.py        OpenAlex + Crossref（核心期刊 ISSN + 检索词）+ arXiv，Semantic Scholar 补充引用数
       ② 筛选   select_papers.py  日期窗口 · DOI/arXiv/标题三重去重 · 关键词相关性门槛
                journals.py       每领域按期刊影响力取 Top 5（OpenAlex 两年平均被引，缓存于 data/journals.json，90 天刷新）
       ③ 分析   analyze.py        Claude 用英文生成一份结构化解读（含 AI 相关性评分，跑题论文自动丢弃）
       ④ 翻译   analyze.py        同一份解读忠实翻译成 zh / zh-hant / ja（四种语言内容完全一致）
       ⑤ 写入   data/papers/*.json → git commit & push
  └─ pipeline/weekly.py（每周日）  本周趋势综述，四语
Vercel / Cloudflare Pages 监听 push → next build（静态导出）→ 上线
```

数据直接存为仓库里的 JSON 文件，Git 历史就是论文数据库的版本记录，零运维、零数据库费用。论文量上万后，可把 `lib/data.ts` 换成 Supabase/PostgreSQL 查询，页面代码不用动。

## 网站结构（每种语言独立 URL，带 hreflang，利于 SEO）

| 路径 | 内容 |
|---|---|
| `/zh/` | 今日研究热点与社会事件（`data/daily/<日期>.json`；没有日报的旧日期显示论文列表） |
| `/zh/paper/<id>/` | 论文详情：文献信息 + 简短摘要（旧论文含完整九段解读），附 schema.org 结构化数据 |
| `/zh/date/2026-12-03/`、`/zh/archive/` | 历史存档 |
| `/zh/search/` | 论文检索（标题/关键词/作者，按领域筛选） |
| `/zh/keywords/` | 关键词追踪（保存在浏览器，未来可升级为 Premium 账号功能） |
| `/zh/method/` | 方法与定义：受控关键词表（主题、纳入理由、各语言检索词）、研究热点与社会热点的定义、最新一天的覆盖情况、局限 |
| `/zh/insights/` | 可视化：各主题研究 vs 社会、每日收录、热点–事件关联图、地区分布、高频关键词（构建时生成 SVG） |
| `/zh/weekly/`、`/zh/monthly/`、`/zh/yearly/` | 周报 / 月报 / 年报（`data/weekly|monthly|yearly/<期>.json`） |
| `/sitemap.xml`、`/robots.txt` | 自动生成，含所有语言版本 |

## 本地运行

**一键启动：双击 `start.bat`。** 首次运行会自动安装网站依赖（`npm install`）、创建 Python 虚拟环境 `.venv` 并安装流水线依赖，然后启动网站并自动打开 http://localhost:3000 。关闭窗口即停止。

手动方式：

```powershell
npm run dev            # http://localhost:3000
```

流水线使用虚拟环境里的 Python：

```powershell
.\.venv\Scripts\python.exe pipeline/run_daily.py --dry-run       # 只抓取+排序，不调用 AI、不写文件（免费）
```

```powershell
.\.venv\Scripts\python.exe pipeline/run_daily.py --max 3         # 需在 .env 中填写 ANTHROPIC_API_KEY
```

### 免费手动模式（当前使用：每天在 Claude Code 对话里下指令）

| 指令示例 | Claude 执行的步骤 |
|---|---|
| “更新今日热点” | `run_daily.py --date D --topics city --export work/candidates-D.json` 抓论文；`news.py --date D` 按受控词表（33 个关键词 × 英/中/日）检索 Google News 并把标题归并为事件、统计媒体数；按下方定义写 `work/daily-D.json`（3–5 个研究热点、3–6 个社会热点，每条一句话 + 1–3 个主题标签；事件附 `outlets`、`criteria`；论文简短摘要，四语）；`import_daily.py work/candidates-D.json work/daily-D.json --news work/news-D.json` 导入（同时写入当天覆盖情况） |
| “写本周周报” | `period_digest.py weekly 2026-W49` 汇总本周日报 → 写 `data/weekly/2026-W49.json`（热点、事件、关联、研究空白、展望，四语） |
| “更新本月月报” | `period_digest.py monthly 2026-12` → 写/覆盖 `data/monthly/2026-12.json`，更新 `updated` 日期 |
| “写年报” | `period_digest.py yearly 2026`（同时列出各月月报）→ 写 `data/yearly/2026.json` |

事件摘要只根据所链接报道的内容撰写，并链接原文。

#### 关键词与热点的定义（网站 `/method/` 页面有四语说明）

- **受控词表** [data/themes.json](data/themes.json)：11 个主题、33 个关键词，每个关键词有英/简/繁/日检索词（各语言第一个词用于新闻检索）和主题的纳入理由。论文相关性检查（`run_daily.py` 把英文词并入 `keywords`）与新闻检索用同一份词表。纳入条件：有专门期刊或稳定论文产出；在中国、日本或全球新闻中常见；足够具体、可检索（不收“可持续发展”这类宽泛词）。
- **研究热点**：近 3 天、有摘要、通过词表相关性检查的论文中，按期刊影响力选最多 12 篇；其中 ≥2 篇共享同一主题即为热点，通常 3–5 个。
- **社会热点**：同时满足 S1 在范围内（词表检索得到且与城市/交通/景观有关）、S2 48 小时内、S3 至少一项：(a) ≥2 家媒体报道 `outlets`、(b) 多人死亡或重大灾害 `casualty`（常见单人交通事故不算）、(c) 政府政策/规划或重大基础设施、服务开通 `official`。选取顺序：(b) 全收 → (c) 且 ≥2 家媒体 → 其余按媒体数；前几天已收录的事件除非有新进展不重复；通常 3–6 个。
- **覆盖记录**：`news.py` 输出检索次数、条目数、事件数、多媒体事件数和各主题事件数；`import_daily.py --news` 把它和论文候选数一起写进日报 `coverage`，在日报页和 `/method/` 显示。以下是旧的单篇完整解读流程（仍可用）：

```powershell
python pipeline/run_daily.py --export work/candidates.json
```

让 Claude 读取 `work/candidates.json`，挑选论文并按相同字段写出 `work/analyses.json`（四种语言），然后导入：

```powershell
python pipeline/import_manual.py work/candidates.json work/analyses.json --featured <论文id>
```

导入时会校验字段和领域 slug，生成的文件与自动流水线完全一致。

## 上线步骤

1. 推到 GitHub 仓库。
2. 仓库 Settings → Secrets → Actions 添加 `ANTHROPIC_API_KEY`（必填），`OPENALEX_EMAIL`、`OPENALEX_API_KEY`、`S2_API_KEY`、`CROSSREF_MAILTO`（可选，提高限额）。注意：OpenAlex 无 key 时同一 IP 每天共用免费额度，用完后本次运行会自动跳过 OpenAlex、只用 Crossref 和 arXiv；建议免费申请 `OPENALEX_API_KEY`。
3. Vercel 导入仓库（框架自动识别 Next.js），设置环境变量 `NEXT_PUBLIC_SITE_URL=https://你的域名`。
4. 示例数据（`demo-*.json` 与示例周报）已于 2026-12-04 删除；代码仍会对 `demo: true` 的内容自动 noindex，需要演示时可再添加。
5. Actions 页面手动触发一次 "Daily digest" 验证，之后每天自动运行。

## 调整领域与数量

全部在 [data/topics.json](data/topics.json)：`openalex_queries`（检索词）、`crossref_issns`（核心期刊 ISSN，命中的论文排序优先）、`crossref_queries`、`arxiv_query`、`keywords`（相关性打分）、`max_per_topic`（默认 5，可改回 10）/ `max_per_day`（默认 20）、`rank_by`（`journal_impact` 或 `relevance`）、`spare_per_topic`（备选篇数，AI 判定跑题时递补）、`primary`（精选论文优先来自该领域）。新增领域只需加一项，网站自动生成对应页面。

## 成本（粗略估算）

默认模型 `claude-opus-5-5`（可用环境变量 `RD_MODEL` 更换）。每篇约 1 次分析（effort=high）+ 1 次翻译（effort=low），约 $0.1–0.2/篇；按每领域 Top 5、4 个领域每天约 20 篇计，约 $2–4/天、每月约 $60–120。降本选项：改用 Message Batches API（半价，适合每日定时任务），或减少 `max_per_day`。

## 内容质量保障

- 分析只依据标题、摘要和元数据；摘要没写的内容会明确说"摘要未说明"，推断的局限性标注"可能："。
- 原文摘要保存在 `abstract_source` 字段，便于核对 AI 摘要。
- 每页标注 AI 生成声明、生成模型，并链接 DOI 原文。
- 被安全分类器拒绝的请求会自动转交备用模型（`fallbacks: "default"`）；失败的论文跳过，不影响当天其他论文。

## SEO 与编辑审核

- 演示内容（`demo: true`）自动 `noindex` 且不进 sitemap；只有真实论文进入索引。
- 每个语言有 RSS：`/en/feed.xml`、`/zh/feed.xml`、`/zh-hant/feed.xml`、`/ja/feed.xml`。
- `/{lang}/about/` 为编辑方针页；在 [data/site.json](data/site.json) 填写编者姓名、主页、简介和联系方式后自动显示（留空则隐藏）。
- 人工审核：对照原文核对并修改解读后，运行
  `python pipeline/mark_reviewed.py <论文id> --by "姓名" --note-zh "编者按……"`，
  页面会显示“已对照原文审核”和编者按（手动模式也可用 `import_manual.py --reviewed-by`）。只在真正核对过后再标记。
