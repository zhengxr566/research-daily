import type { Metadata } from "next";
import type { Lang } from "@/lib/types";
import { alternates } from "@/lib/site";
import { formatDate, t } from "@/lib/i18n";
import { getInsights } from "@/lib/insights";
import { getThemes } from "@/lib/data";
import { DailyColumns, Legend, LinkMap, RankedBars, TableView, ThemeButterfly } from "@/components/Charts";
import VizTooltip from "@/components/VizTooltip";
import TrendExplorer from "@/components/TrendExplorer";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang: l } = await params;
  const lang = l as Lang;
  return { title: t(lang).nav.insights, description: t(lang).insightsIntro, alternates: alternates(lang, "/insights/") };
}

export default async function Insights({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params;
  const lang = l as Lang;
  const d = t(lang);
  const ins = getInsights(lang, d.region);
  const fmt = (x: string) => formatDate(x, lang, { month: "numeric", day: "numeric" });
  const legend = [
    { cls: "key-research", label: d.research },
    { cls: "key-society", label: d.society },
  ];
  const themed = ins.themeRows.filter((r) => r.research + r.society > 0);
  return (
    <main className="wrap">
      <VizTooltip />
      <section className="hero">
        <div className="eyebrow">{d.nav.insights}</div>
        <h1 className="page-title">{d.themeAttention}</h1>
        <p className="lead">{d.insightsIntro}</p>
      </section>

      <ul className="kpis">
        <li className="kpi"><b>{ins.totals.days}</b><span>{d.daysCollected}</span></li>
        <li className="kpi"><b>{ins.totals.research}</b><span>{d.research}</span></li>
        <li className="kpi"><b>{ins.totals.society}</b><span>{d.society}</span></li>
        <li className="kpi"><b>{ins.totals.papers}</b><span>{d.todaysPapers.replace(/^(Today's|今日|本日の)\s?/, "") || d.papers}</span></li>
      </ul>

      <div style={{ marginTop: 32 }} />
      <TrendExplorer
        items={ins.trendItems}
        themes={ins.trendThemes}
        vocab={getThemes().map((th) => ({
          theme: th.slug,
          name: th.name[lang],
          keywords: (th.keywords ?? []).map((k) => ({
            id: k.id,
            label: lang === "en" ? k.en[0] : `${k[lang][0]} · ${k.en[0]}`,
            terms: [...k.en, ...k.zh, ...k["zh-hant"], ...k.ja],
          })),
        }))}
        labels={{ ...d.trend, kwNote: d.kwNote }}
        lang={lang}
        methodHref={`/${lang}/method/#vocabulary`}
        methodLabel={d.method}
      />

      <div className="section-label">{d.themesLabel}</div>
      <div className="viz-grid">
        <section className="card viz-card wide viz">
          <h2>{d.themeAttention}</h2>
          <p className="viz-note">{d.themeAttentionNote}</p>
          <Legend items={legend} />
          {themed.length ? <ThemeButterfly rows={themed} research={d.research} society={d.society} /> : <p className="viz-empty">{d.noData}</p>}
          <TableView summary={d.tableView} head={[d.theme, d.research, d.society]} rows={ins.themeRows.map((r) => [r.name, r.research, r.society])} />
        </section>

        <section className="card viz-card wide viz">
          <h2>{d.dailyCollection}</h2>
          <Legend items={legend} />
          {ins.days.length ? <DailyColumns days={ins.days} research={d.research} society={d.society} fmt={fmt} /> : <p className="viz-empty">{d.noData}</p>}
          <TableView summary={d.tableView} head={["", d.research, d.society, d.papers]} rows={ins.days.map((x) => [x.date, x.research, x.society, x.papers])} />
        </section>

        {ins.linkDay && (
          <section className="card viz-card wide viz">
            <h2>{d.linkMap}</h2>
            <p className="viz-note">{formatDate(ins.linkDay.date, lang)}</p>
            <Legend items={legend} />
            <LinkMap day={ins.linkDay} />
          </section>
        )}

        <section className="card viz-card viz">
          <h2>{d.regions}</h2>
          {ins.regions.length ? <RankedBars rows={ins.regions} cls="bar-s" /> : <p className="viz-empty">{d.noData}</p>}
          <TableView summary={d.tableView} head={["", d.society]} rows={ins.regions.map((r) => [r.label, r.n])} />
        </section>

        <section className="card viz-card viz">
          <h2>{d.topKeywords}</h2>
          {ins.keywords.length ? <RankedBars rows={ins.keywords} cls="bar-r" /> : <p className="viz-empty">{d.noData}</p>}
          <TableView summary={d.tableView} head={["", "n"]} rows={ins.keywords.map((r) => [r.label, r.n])} />
        </section>
      </div>
      <p className="ai-notice">{d.eventsNotice}</p>
    </main>
  );
}
