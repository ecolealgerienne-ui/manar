import { z } from "zod";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { assertSameOrigin, handle, HttpError, json, readJson } from "@/lib/http";

// Sans status : simple consultation (ne rétrograde pas « lu » ou « appris »).
const body = z.object({ level: z.union([z.literal(2), z.literal(10), z.literal(30)]), status: z.enum(["VIEWED", "READ", "LEARNED"]).optional() });

export const PUT = handle(async (request: Request, context: { params: Promise<{ slug: string }> }) => {
  assertSameOrigin(request);
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new HttpError(400, "Requête invalide.");
  const topic = await db.topic.findUnique({ where: { slug: (await context.params).slug } });
  if (!topic) throw new HttpError(404, "Sujet introuvable.");
  const { level, status } = parsed.data;
  if (!status) await db.topic.update({ where: { id: topic.id }, data: { viewCount: { increment: 1 } } });

  const user = await currentUser();
  if (!user) {
    if (status) throw new HttpError(401, "Connectez-vous pour suivre votre progression.");
    return json({ ok: true });
  }
  const change = { lastLevel: level, lastViewedAt: new Date(), ...(status && { status }) };
  await db.topicProgress.upsert({
    where: { userId_topicId: { userId: user.id, topicId: topic.id } },
    update: change,
    create: { userId: user.id, topicId: topic.id, ...change },
  });
  return json({ ok: true });
});
