import { destroySession } from "@/lib/auth/session";
import { assertSameOrigin, handle, json } from "@/lib/http";

export const POST = handle(async (request: Request) => {
  assertSameOrigin(request);
  await destroySession();
  return json({ ok: true });
});
