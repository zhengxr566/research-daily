import type { CountRow, DayRow, LinkDay, ThemeRow } from "@/lib/insights";

/*
 * Server-rendered SVG charts. Marks follow the dataviz spec: thin bars with 4px rounded data
 * ends anchored to the baseline, 2px gaps, recessive grid, direct value labels, a legend for
 * two series, hover tooltips via data-tip (see VizTooltip) and a table view under each chart.
 */

const CJK = /[　-鿿＀-￯]/;
function textWidth(s: string, px = 12) {
  let w = 0;
  for (const ch of s) w += CJK.test(ch) ? px : px * 0.56;
  return w;
}
function clip(s: string, maxW: number, px = 12) {
  if (textWidth(s, px) <= maxW) return s;
  let out = "";
  for (const ch of s) {
    if (textWidth(out + ch + "…", px) > maxW) break;
    out += ch;
  }
  return out + "…";
}

/** Horizontal bar from x0 growing by w (w may be negative = leftward), rounded only at the data end. */
function hbar(x0: number, y: number, w: number, h: number, r = 4) {
  if (Math.abs(w) < 0.5) return "";
  const rr = Math.min(r, Math.abs(w), h / 2);
  if (w > 0) {
    const x1 = x0 + w;
    return `M${x0},${y}H${x1 - rr}Q${x1},${y} ${x1},${y + rr}V${y + h - rr}Q${x1},${y + h} ${x1 - rr},${y + h}H${x0}Z`;
  }
  const x1 = x0 + w;
  return `M${x0},${y}H${x1 + rr}Q${x1},${y} ${x1},${y + rr}V${y + h - rr}Q${x1},${y + h} ${x1 + rr},${y + h}H${x0}Z`;
}
/** Vertical column from baseline y0 up by h, rounded only at the top. */
function vbar(x: number, y0: number, w: number, h: number, r = 4) {
  if (h < 0.5) return "";
  const rr = Math.min(r, h, w / 2);
  const y1 = y0 - h;
  return `M${x},${y0}V${y1 + rr}Q${x},${y1} ${x + rr},${y1}H${x + w - rr}Q${x + w},${y1} ${x + w},${y1 + rr}V${y0}Z`;
}

export function Legend({ items }: { items: { cls: string; label: string }[] }) {
  return (
    <ul className="legend">
      {items.map((it) => (
        <li key={it.label}>
          <span className={`key ${it.cls}`} />
          {it.label}
        </li>
      ))}
    </ul>
  );
}

/** Back-to-back bars: research hotspots to the left, social events to the right, per theme. */
export function ThemeButterfly({ rows, research, society }: { rows: ThemeRow[]; research: string; society: string }) {
  const W = 1040, labelW = 200, rowH = 28, barH = 10, top = 8;
  const side = (W - labelW) / 2;
  const cxL = side, cxR = side + labelW;
  const max = Math.max(1, ...rows.map((r) => Math.max(r.research, r.society)));
  const sc = (v: number) => (v / max) * (side - 28);
  const H = top + rows.length * rowH + 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${research} / ${society}`}>
      <line className="baseline" x1={cxL} x2={cxL} y1={top - 4} y2={H} />
      <line className="baseline" x1={cxR} x2={cxR} y1={top - 4} y2={H} />
      {rows.map((r, i) => {
        const y = top + i * rowH;
        const by = y + (rowH - barH) / 2;
        const tip = `${r.name}\n${research}: ${r.research}\n${society}: ${r.society}`;
        return (
          <g className="row" key={r.slug}>
            <rect className="hit" x={0} y={y} width={W} height={rowH} data-tip={tip} />
            <path className="bar-r" d={hbar(cxL, by, -sc(r.research), barH)} pointerEvents="none" />
            <path className="bar-s" d={hbar(cxR, by, sc(r.society), barH)} pointerEvents="none" />
            {r.research > 0 && (
              <text className="val" x={cxL - sc(r.research) - 6} y={by + barH - 2} textAnchor="end" pointerEvents="none">
                {r.research}
              </text>
            )}
            {r.society > 0 && (
              <text className="val" x={cxR + sc(r.society) + 6} y={by + barH - 2} pointerEvents="none">
                {r.society}
              </text>
            )}
            <text className="cat" x={W / 2} y={by + barH - 1} textAnchor="middle" pointerEvents="none">
              {clip(r.name, labelW - 16)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Grouped columns per day: research hotspots and social events. */
export function DailyColumns({ days, research, society, fmt }: { days: DayRow[]; research: string; society: string; fmt: (d: string) => string }) {
  const W = 1040, H = 170, left = 28, bottom = 26, top = 10;
  const shown = days.slice(-30);
  const max = Math.max(1, ...shown.map((d) => Math.max(d.research, d.society)));
  const ticks = Array.from(new Set([0, Math.ceil(max / 2), max]));
  const plotW = W - left - 8, plotH = H - top - bottom;
  const slot = plotW / Math.max(shown.length, 14);
  const colW = Math.min(14, (slot - 10) / 2);
  const y = (v: number) => (v / max) * plotH;
  const y0 = H - bottom;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${research} / ${society}`}>
      {ticks.map((t) => (
        <g key={t}>
          <line className="grid-line" x1={left} x2={W - 8} y1={y0 - y(t)} y2={y0 - y(t)} />
          <text className="axis-label" x={left - 8} y={y0 - y(t) + 4} textAnchor="end">
            {t}
          </text>
        </g>
      ))}
      <line className="baseline" x1={left} x2={W - 8} y1={y0} y2={y0} />
      {shown.map((d, i) => {
        const cx = left + slot * i + slot / 2;
        const tip = `${fmt(d.date)}\n${research}: ${d.research}\n${society}: ${d.society}`;
        return (
          <g className="row" key={d.date}>
            <rect className="hit" x={cx - slot / 2} y={top} width={slot} height={plotH + bottom} data-tip={tip} />
            <path className="bar-r" d={vbar(cx - colW - 1, y0, colW, y(d.research))} pointerEvents="none" />
            <path className="bar-s" d={vbar(cx + 1, y0, colW, y(d.society))} pointerEvents="none" />
            {(shown.length <= 10 || i === shown.length - 1 || i % 5 === 0) && (
              <text className="axis-label" x={cx} y={H - 8} textAnchor="middle" pointerEvents="none">
                {fmt(d.date)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Ranked horizontal bars, one hue. */
export function RankedBars({ rows, cls }: { rows: CountRow[]; cls: "bar-r" | "bar-s" }) {
  const W = 480, labelW = 150, rowH = 26, barH = 10;
  const max = Math.max(1, ...rows.map((r) => r.n));
  const sc = (v: number) => (v / max) * (W - labelW - 30);
  const H = rows.length * rowH + 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img">
      <line className="baseline" x1={labelW} x2={labelW} y1={0} y2={H} />
      {rows.map((r, i) => {
        const yy = i * rowH;
        const by = yy + (rowH - barH) / 2;
        return (
          <g className="row" key={r.key}>
            <rect className="hit" x={0} y={yy} width={W} height={rowH} data-tip={`${r.label}: ${r.n}`} />
            <text className="cat" x={labelW - 8} y={by + barH - 1} textAnchor="end" pointerEvents="none">
              {clip(r.label, labelW - 12)}
            </text>
            <path className={cls} d={hbar(labelW, by, sc(r.n), barH)} pointerEvents="none" />
            <text className="val" x={labelW + sc(r.n) + 6} y={by + barH - 1} pointerEvents="none">
              {r.n}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** Bipartite map of the latest day: research hotspots (left) linked to social events (right). */
export function LinkMap({ day }: { day: LinkDay }) {
  const W = 1040, rowH = 38, top = 14, nodeR = 6;
  const n = Math.max(day.hotspots.length, day.events.length);
  const H = top * 2 + (n - 1) * rowH + 10;
  const xL = 360, xR = W - 360;
  const offL = ((n - day.hotspots.length) * rowH) / 2;
  const offR = ((n - day.events.length) * rowH) / 2;
  const posL = new Map(day.hotspots.map((h, i) => [h.id, top + offL + i * rowH]));
  const posR = new Map(day.events.map((e, i) => [e.id, top + offR + i * rowH]));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img">
      {day.links.map(([h, e]) => {
        const y1 = posL.get(h), y2 = posR.get(e);
        if (y1 === undefined || y2 === undefined) return null;
        const mx = (xL + xR) / 2;
        return <path key={`${h}-${e}`} className="link" d={`M${xL},${y1} C${mx},${y1} ${mx},${y2} ${xR},${y2}`} />;
      })}
      {day.hotspots.map((h, i) => {
        const y = posL.get(h.id)!;
        const k = day.links.filter(([hh]) => hh === h.id).length;
        return (
          <g className="node" key={h.id}>
            <circle className="node-r node-ring" cx={xL} cy={y} r={nodeR} data-tip={`${String(i + 1).padStart(2, "0")} ${h.label}\n→ ${k}`} />
            <text className="node-label" x={xL - 14} y={y + 4} textAnchor="end" pointerEvents="none">
              {clip(`${String(i + 1).padStart(2, "0")} ${h.label}`, xL - 24)}
            </text>
          </g>
        );
      })}
      {day.events.map((e) => {
        const y = posR.get(e.id)!;
        return (
          <g className="node" key={e.id}>
            <circle className="node-s node-ring" cx={xR} cy={y} r={nodeR} data-tip={e.label} />
            <text className="node-label" x={xR + 14} y={y + 4} pointerEvents="none">
              {clip(e.label, W - xR - 24)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function TableView({ summary, head, rows }: { summary: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="viz-table">
      <summary>{summary}</summary>
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
