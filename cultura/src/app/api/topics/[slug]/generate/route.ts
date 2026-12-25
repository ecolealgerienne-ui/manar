import { z } from "zod";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { assertSameOrigin, clientKey, handle, HttpError, json, readJson } from "@/lib/http";
import { startGeneration } from "@/lib/topics";

const body = z.object({ level: z.union([z.literal(2), z.literal(10), z.literal(30)]) });

export const POST = handle(async (request: Request, context: { params: Promise<{ slug: string }> }) => {
  assertSameOrigin(request);
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new HttpError(400, "Niveau inconnu.");
  const topic = await db.topic.findUnique({ where: { slug: (await context.params).slug } });
  if (!topic) throw new HttpError(404, "Sujet introuvable.");
  const user = await currentUser();
  const job = await startGeneration(topic.id, parsed.data.level, { userId: user?.id ?? null, key: clientKey(request) });
  return json({ jobId: job?.id ?? null });
});
