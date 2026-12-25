import type { BetaContentBlock } from "@anthropic-ai/sdk/resources/beta/messages";
import { isHttpUrl } from "@/lib/text";

export type FoundSource = { url: string; title: string; pageAge: string | null };

/**
 * Extrait les sources des blocs renvoyés par les outils web (et non du texte libre),
 * puis annote les notes avec les numéros correspondants.
 */
export function extractResearch(
  blocks: BetaContentBlock[],
  known: { url: string; number: number }[],
  max: number,
): { notes: string; sources: (FoundSource & { number: number })[] } {
  const found = new Map<string, FoundSource>();
  const cited = new Set<string>();
  const fetched = new Set<string>();

  const add = (url: string, title: string | null | undefined, pageAge: string | null = null) => {
    if (!isHttpUrl(url)) return;
    const previous = found.get(url);
    found.set(url, { url, title: previous?.title || title || url, pageAge: previous?.pageAge ?? pageAge });
  };

  for (const block of blocks) {
    if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const result of block.content) add(result.url, result.title, result.page_age);
    } else if (block.type === "web_fetch_tool_result" && block.content.type === "web_fetch_result") {
      add(block.content.url, block.content.content.title);
      fetched.add(block.content.url);
    }
  }
  for (const block of blocks) {
    if (block.type !== "text") continue;
    for (const citation of block.citations ?? []) {
      // Une citation n'ajoute jamais de source absente des résultats.
      if (citation.type === "web_search_result_location" && found.has(citation.url)) cited.add(citation.url);
    }
  }

  const ranked = [...new Set([...cited, ...fetched])].filter((url) => found.has(url));
  for (const url of found.keys()) {
    if (ranked.length >= 4) break;
    if (!ranked.includes(url)) ranked.push(url);
  }

  const numbers = new Map(known.map((s) => [s.url, s.number]));
  let next = Math.max(0, ...known.map((s) => s.number)) + 1;
  const sources = ranked.slice(0, max).map((url) => {
    if (!numbers.has(url)) numbers.set(url, next++);
    return { ...found.get(url)!, number: numbers.get(url)! };
  });
  const listed = new Set(sources.map((s) => s.url));

  const notes = blocks
    .map((block) => {
      if (block.type !== "text") return "";
      const refs = new Set(
        (block.citations ?? []).flatMap((c) =>
          c.type === "web_search_result_location" && listed.has(c.url) ? [`[${numbers.get(c.url)}]`] : [],
        ),
      );
      return refs.size ? `${block.text} ${[...refs].join("")}` : block.text;
    })
    .join("")
    .trim();

  return { notes, sources };
}
