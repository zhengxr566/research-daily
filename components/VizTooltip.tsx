"use client";
import { useEffect, useRef } from "react";

/** One shared tooltip for every [data-tip] mark inside .viz containers. */
export default function VizTooltip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tip = ref.current!;
    const move = (ev: PointerEvent) => {
      const el = (ev.target as Element | null)?.closest?.(".viz [data-tip]");
      if (!el) {
        tip.style.opacity = "0";
        return;
      }
      tip.textContent = "";
      el.getAttribute("data-tip")!
        .split("\n")
        .forEach((line, i) => {
          const div = document.createElement("div");
          div.textContent = line;
          if (i === 0) div.style.fontWeight = "600";
          tip.appendChild(div);
        });
      const pad = 14;
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const x = Math.min(ev.clientX + pad, window.innerWidth - w - 8);
      const y = ev.clientY + pad + h > window.innerHeight ? ev.clientY - h - pad : ev.clientY + pad;
      tip.style.transform = `translate(${x}px, ${y}px)`;
      tip.style.opacity = "1";
    };
    document.addEventListener("pointermove", move);
    return () => document.removeEventListener("pointermove", move);
  }, []);
  return <div ref={ref} className="viz-tip" style={{ left: 0, top: 0 }} aria-hidden="true" />;
}
