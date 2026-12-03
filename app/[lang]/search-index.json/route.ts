import { LANGS, type Lang } from "@/lib/types";
import { searchIndex } from "@/lib/data";

// Emitted at build time as /{lang}/search-index.json — used by Search and Keyword Tracking.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang: l } = await params; const lang = l as Lang;
  return Response.json(searchIndex(lang));
}
