import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { assertSameOrigin, clientKey, handle, HttpError, json, readJson } from "@/lib/http";
import { consume, MINUTE } from "@/lib/rate-limit";

const body = z.object({ email: z.string().trim().toLowerCase().max(200), password: z.string().max(200) });
// Comparaison factice quand le compte n'existe pas, pour ne pas le révéler par le temps de réponse.
const dummy = hashPassword("compte-inexistant");

export const POST = handle(async (request: Request) => {
  assertSameOrigin(request);
  const parsed = body.safeParse(await readJson(request));
  if (!parsed.success) throw new HttpError(400, "Identifiants invalides.");
  const { email, password } = parsed.data;
  if (await consume([
    { bucket: `login:${email}`, max: 8, windowMs: 15 * MINUTE },
    { bucket: `login-ip:${clientKey(request)}`, max: 100, windowMs: 15 * MINUTE },
  ])) {
    throw new HttpError(429, "Trop d'essais. Patientez quelques minutes.");
  }
  const user = await db.user.findUnique({ where: { email } });
  const valid = await verifyPassword(password, user?.passwordHash ?? (await dummy));
  if (!user || !valid) throw new HttpError(401, "E-mail ou mot de passe incorrect.");
  await createSession(user.id);
  return json({ ok: true });
});
