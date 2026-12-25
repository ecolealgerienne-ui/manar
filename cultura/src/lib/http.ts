import { createHash } from "node:crypto";
import { env } from "@/lib/env";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Refuse les requêtes d'écriture venant d'une autre origine (CSRF). */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  let ok = false;
  try {
    ok = Boolean(origin && host && new URL(origin).host === host);
  } catch {
    ok = false;
  }
  if (!ok) throw new HttpError(403, "Origine de la requête refusée.");
}

export async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 10_000) throw new HttpError(413, "Requête trop volumineuse.");
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, "Requête illisible.");
  }
}

/** Identifiant anonymisé du client. Sans proxy de confiance, tous les anonymes partagent un compartiment. */
export function clientKey(request: Request): string {
  const forwarded = env.trustProxy ? request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() : undefined;
  return createHash("sha256").update(forwarded || "anonymous").digest("hex").slice(0, 24);
}

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: "Une erreur interne est survenue." }, 500);
    }
  };
}
