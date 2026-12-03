"use client";
import { useEffect } from "react";

/** Static-export friendly: pick a language from the browser on the bare "/" URL. */
export default function LangRedirect() {
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem("rd-lang"); } catch {}
    const nav = (navigator.languages?.[0] || navigator.language || "en").toLowerCase();
    const guess = nav.startsWith("ja") ? "ja"
      : /^zh-(tw|hk|mo|hant)/.test(nav) ? "zh-hant"
      : nav.startsWith("zh") ? "zh" : "en";
    window.location.replace(`/${saved || guess}/`);
  }, []);
  return null;
}
