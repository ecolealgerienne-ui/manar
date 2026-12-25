import { z } from "zod";
import { hashPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { assertSameOrigin, clientKey, handle, HttpError, json, readJson } from "@/lib/http";
import { consume, HOUR } from "@/lib/rate-limit";

const body = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().pipe(z.email().max(200)),
  password: z.string().min(10).max(200),
});

export const POST = handle(async (request: Request) => {
  assertSameOrigin(request);
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new HttpError(400, "Vérifiez le nom, l'adresse e-mail et le mot de passe (10 caractères minimum).");
  if (await consume([{ bucket: `signup:${clientKey(request)}`, max: 20, windowMs: HOUR }])) {
    throw new HttpError(429, "Trop d'inscriptions. Réessayez plus tard.");
  }
  const { name, email, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) throw new HttpError(409, "Un compte existe déjà avec cette adresse.");
  const user = await db.user.create({ data: { name, email, passwordHash: await hashPassword(password) } });
  await createSession(user.id);
  return json({ ok: true }, 201);
});
