// Essai réel et FACTURÉ : génère les fiches d'un sujet avec la vraie API et affiche de quoi les juger.
// Usage : npm run essai -- "Marie Curie" 2 10
import "dotenv/config";
import { db } from "../src/lib/db";
import { env } from "../src/lib/env";
import { isLevel, type SheetContent } from "../src/lib/ai/schema";
import { generateSheet, resolveTopic } from "../src/lib/topics";

const [query, ...rest] = process.argv.slice(2);
const levels = (rest.length ? rest.map(Number) : [2]).filter(isLevel);
if (!query || !levels.length) {
  console.error('Usage : npm run essai -- "Marie Curie" 2 10   (niveaux : 2, 10, 30)');
  process.exit(1);
}
if (!env.aiConfigured) {
  console.error("ANTHROPIC_API_KEY est absente du fichier .env.");
  process.exit(1);
}

// Compte la consommation à partir du journal [ia] de chaque appel.
const total = { appels: 0, entree: 0, sortie: 0, cacheEcrit: 0, cacheLu: 0, recherches: 0 };
const info = console.info.bind(console);
console.info = (...args: unknown[]) => {
  if (args[0] !== "[ia]") return info(...args);
  const usage = JSON.parse(String(args[3]));
  total.appels++;
  total.entree += usage.input_tokens ?? 0;
  total.sortie += usage.output_tokens ?? 0;
  total.cacheEcrit += usage.cache_creation_input_tokens ?? 0;
  total.cacheLu += usage.cache_read_input_tokens ?? 0;
  total.recherches += usage.server_tool_use?.web_search_requests ?? 0;
};

try {
  const topic = await resolveTopic(query, { userId: null, key: "essai" });
  info(`Sujet : ${topic.title} (${topic.kind}), modèle ${env.model}`);
  for (const level of levels) {
    const start = Date.now();
    if (await db.sheet.findUnique({ where: { topicId_level: { topicId: topic.id, level } } })) {
      info(`\n[${level} min] déjà en cache.`);
    } else {
      await generateSheet(topic.id, level, async (step) => info(`[${level} min] ${step}…`));
    }
    const sheet = await db.sheet.findUniqueOrThrow({ where: { topicId_level: { topicId: topic.id, level } } });
    const content = sheet.content as SheetContent;
    info(`\n=== ${level} min : lecture estimée ${sheet.readingMinutes} min, générée en ${Math.round((Date.now() - start) / 1000)} s ===`);
    info(content.introduction);
    info("Rubriques : " + content.sections.map((s) => s.heading).join(" | "));
    info("À retenir :\n- " + content.keyPoints.join("\n- "));
    info(`Lire la fiche : http://localhost:3000/sujets/${topic.slug}?niveau=${level}`);
  }
  info("\nSources à vérifier :");
  for (const s of await db.source.findMany({ where: { topicId: topic.id }, orderBy: { number: "asc" } })) {
    info(`[${s.number}] ${s.title} — ${s.url}`);
  }
} finally {
  info("\nConsommation :", total);
  await db.$disconnect();
}
