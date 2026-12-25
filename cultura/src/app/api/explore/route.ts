import { z } from "zod";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { assertSameOrigin, clientKey, handle, HttpError, json, readJson } from "@/lib/http";
import { resolveTopic, startGeneration } from "@/lib/topics";

const body = z.object({ query: z.string().trim().min(2).max(200), level: z.union([z.literal(2), z.literal(10), z.literal(30)]) });

export const POST = handle(async (request: Request) => {
  assertSameOrigin(request);
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new HttpError(400, "Saisissez entre 2 et 200 caractères.");
  const { query, level } = parsed.data;
  const user = await currentUser();
  const actor = { userId: user?.id ?? null, key: clientKey(request) };

  const topic = await resolveTopic(query, actor);
  if (user) await db.searchHistory.create({ data: { userId: user.id, topicId: topic.id, query } });

  // La fiche s'ouvre même si la génération est refusée (quota, IA absente) : la page l'explique.
  let notice: string | undefined;
  try {
    await startGeneration(topic.id, level, actor);
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    notice = error.message;
  }
  return json({ url: `/sujets/${encodeURIComponent(topic.slug)}?niveau=${level}`, notice });
});
