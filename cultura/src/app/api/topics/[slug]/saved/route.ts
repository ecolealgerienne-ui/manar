import { z } from "zod";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { assertSameOrigin, handle, HttpError, json, readJson } from "@/lib/http";

const body = z.object({ saved: z.boolean() });

export const PUT = handle(async (request: Request, context: { params: Promise<{ slug: string }> }) => {
  assertSameOrigin(request);
  const user = await currentUser();
  if (!user) throw new HttpError(401, "Connectez-vous pour sauvegarder des fiches.");
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new HttpError(400, "Requête invalide.");
  const topic = await db.topic.findUnique({ where: { slug: (await context.params).slug } });
  if (!topic) throw new HttpError(404, "Sujet introuvable.");
  const data = { userId: user.id, topicId: topic.id };
  if (parsed.data.saved) await db.savedTopic.createMany({ data: [data], skipDuplicates: true });
  else await db.savedTopic.deleteMany({ where: data });
  return json({ saved: parsed.data.saved });
});
