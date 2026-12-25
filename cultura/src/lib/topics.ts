import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { AiError } from "@/lib/ai/client";
import { research, understand, writeSheet } from "@/lib/ai/pipeline";
import { cleanSheet, readingMinutes, type Level, type SheetContent } from "@/lib/ai/schema";
import { HttpError } from "@/lib/http";
import { consume, DAY } from "@/lib/rate-limit";
import { publisherOf, queryKey, slugify } from "@/lib/text";

export type Actor = { userId: string | null; key: string };

const actorBucket = (kind: string, actor: Actor) => `${kind}:${actor.userId ?? `anon:${actor.key}`}`;

function requireAi() {
  if (!env.aiConfigured) throw new HttpError(503, "La recherche IA n'est pas configurée sur ce serveur (ANTHROPIC_API_KEY manquante). Les fiches déjà créées restent consultables.");
}

/** Retrouve le sujet d'une recherche, sans appeler l'IA si la formulation est déjà connue. */
export async function resolveTopic(query: string, actor: Actor) {
  const key = queryKey(query);
  if (key.length < 2) throw new HttpError(400, "Précisez votre recherche.");
  const known = await db.topicAlias.findUnique({ where: { key }, include: { topic: true } });
  if (known) return known.topic;

  requireAi();
  if (await consume([{ bucket: actorBucket("intake", actor), max: 40, windowMs: DAY }])) {
    throw new HttpError(429, "Trop de nouvelles recherches aujourd'hui. Revenez demain.");
  }
  let intake;
  try {
    intake = await understand(query);
  } catch (error) {
    if (error instanceof AiError) throw new HttpError(502, error.message);
    throw error;
  }
  if (!intake.accepted) throw new HttpError(422, intake.refusalReason || "Cette demande ne relève pas de la culture générale.");

  const title = intake.title.trim().slice(0, 150);
  const slug = slugify(title);
  if (!slug) throw new HttpError(422, "Sujet non reconnu.");
  const category = await db.category.findUnique({ where: { slug: intake.categorySlug } });
  const topic = await db.topic.upsert({
    where: { slug },
    update: {},
    create: { slug, title, kind: intake.kind, sensitivity: intake.sensitivity, categoryId: category?.id },
  });
  await db.topicAlias.createMany({
    data: [...new Set([key, queryKey(title)])].map((k) => ({ key: k, topicId: topic.id })),
    skipDuplicates: true,
  });
  return topic;
}

const HEARTBEAT_MS = 10_000;
const STALE_MS = 60_000;

async function releaseStaleJobs(topicId: string) {
  await db.generationJob.updateMany({
    where: { topicId, status: "RUNNING", heartbeatAt: { lt: new Date(Date.now() - STALE_MS) } },
    data: { status: "FAILED", lockKey: null, error: "La génération a été interrompue (redémarrage du serveur). Relancez-la." },
  });
}

export async function runningJob(topicId: string) {
  await releaseStaleJobs(topicId);
  return db.generationJob.findUnique({ where: { lockKey: topicId } });
}

/**
 * Lance la génération en arrière-plan si nécessaire. Nécessite un serveur Node persistant.
 * Retourne null si la fiche existe déjà.
 */
export async function startGeneration(topicId: string, level: Level, actor: Actor) {
  if (await db.sheet.findUnique({ where: { topicId_level: { topicId, level } } })) return null;
  const current = await runningJob(topicId);
  if (current) return current;
  requireAi();

  const exhausted = await consume([
    { bucket: actorBucket("gen", actor), max: actor.userId ? env.quotaUser : env.quotaAnonymous, windowMs: DAY },
    { bucket: "gen:global", max: env.quotaGlobal, windowMs: DAY },
  ]);
  if (exhausted) {
    throw new HttpError(429, exhausted === "gen:global"
      ? "La limite quotidienne de génération du site est atteinte. Les fiches existantes restent consultables."
      : actor.userId
        ? "Vous avez atteint votre limite de nouvelles fiches pour aujourd'hui."
        : "Limite atteinte pour les visiteurs. Créez un compte pour générer davantage de fiches.");
  }

  const created = await db.generationJob.createMany({
    data: [{ topicId, level, lockKey: topicId, step: "Préparation" }],
    skipDuplicates: true,
  });
  const job = await db.generationJob.findUniqueOrThrow({ where: { lockKey: topicId } });
  if (created.count) void runJob(job.id, topicId, level);
  return job;
}

async function runJob(jobId: string, topicId: string, level: Level) {
  const update = (data: { step?: string; status?: "DONE" | "FAILED"; error?: string; lockKey?: null }) =>
    db.generationJob.update({ where: { id: jobId }, data: { ...data, heartbeatAt: new Date() } });
  const heartbeat = setInterval(() => void update({}).catch(() => {}), HEARTBEAT_MS);
  try {
    await generateSheet(topicId, level, (step) => update({ step }).then(() => {}));
    await update({ status: "DONE", step: "Terminé", lockKey: null });
  } catch (error) {
    console.error("Génération en échec", error);
    const message = error instanceof AiError ? error.message : "La génération a échoué. Réessayez.";
    await update({ status: "FAILED", error: message, lockKey: null }).catch(console.error);
  } finally {
    clearInterval(heartbeat);
  }
}

export async function generateSheet(topicId: string, level: Level, onStep: (step: string) => Promise<void>) {
  const topic = await db.topic.findUniqueOrThrow({
    where: { id: topicId },
    include: { research: true, sources: { orderBy: { number: "asc" } }, sheets: true },
  });

  const depth = level === 30 ? "DEEP" : "STANDARD";
  let notes = topic.research.find((r) => r.depth === depth)?.notes;
  let sources = topic.sources;
  if (!notes) {
    await onStep(depth === "DEEP" ? "Recherche documentaire approfondie" : "Recherche et recoupement des sources");
    const previous = topic.research.find((r) => r.depth === "STANDARD")?.notes;
    const found = await research({ title: topic.title, depth, previousNotes: previous, known: sources });
    notes = depth === "DEEP" && previous ? `${previous}\n\n${found.notes}` : found.notes;
    await db.$transaction([
      db.source.createMany({
        data: found.sources.map((s) => ({
          topicId, number: s.number, url: s.url, title: s.title.slice(0, 300), publisher: publisherOf(s.url), pageAge: s.pageAge,
        })),
        skipDuplicates: true,
      }),
      db.research.create({ data: { topicId, depth, notes } }),
    ]);
    sources = await db.source.findMany({ where: { topicId }, orderBy: { number: "asc" } });
  }

  await onStep("Rédaction de la fiche");
  const reference = [...topic.sheets].sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level))[0];
  const written = await writeSheet({
    title: topic.title,
    kind: topic.kind,
    level,
    notes,
    sources,
    reference: reference && { level: reference.level, content: reference.content as SheetContent },
  });
  const content = cleanSheet(written, new Set(sources.map((s) => s.number)));
  if (!content.sections.length) throw new AiError("La fiche générée était vide. Réessayez.");

  await db.$transaction([
    db.sheet.create({ data: { topicId, level, content, readingMinutes: readingMinutes(content), model: env.model } }),
    db.topic.update({ where: { id: topicId }, data: { summary: content.summary.slice(0, 500) } }),
  ]);
}
