import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { BetaMessage, MessageCreateParamsNonStreaming } from "@anthropic-ai/sdk/resources/beta/messages";
import type { z } from "zod";
import { env } from "@/lib/env";

/** Erreur dont le message peut être montré à l'utilisateur. */
export class AiError extends Error {}

let client: Anthropic | undefined;
function getClient(): Anthropic {
  if (!env.aiConfigured) throw new AiError("La recherche IA n'est pas configurée : ajoutez ANTHROPIC_API_KEY côté serveur.");
  return (client ??= new Anthropic({ maxRetries: 3 }));
}

type Params = Omit<MessageCreateParamsNonStreaming, "model">;

export async function call(params: Params): Promise<BetaMessage> {
  const model = env.model;
  // Reprise automatique par un autre modèle si les filtres de sécurité refusent (modèles qui le permettent).
  const fallback = /^claude-(fable-5|opus-5|sonnet-5-[56])/.test(model)
    ? { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const }
    : {};
  let message: BetaMessage;
  try {
    message = await getClient().beta.messages.stream({ ...params, ...fallback, model }).finalMessage();
  } catch (error) {
    if (error instanceof AiError) throw error;
    console.error("Appel IA en échec", error);
    if (error instanceof Anthropic.AuthenticationError) throw new AiError("La clé API Anthropic est refusée.");
    if (error instanceof Anthropic.PermissionDeniedError) throw new AiError("La clé API n'a pas accès à ce modèle ou à la recherche web.");
    if (error instanceof Anthropic.RateLimitError) throw new AiError("Le service IA est saturé. Réessayez dans quelques minutes.");
    throw new AiError("Le service IA est momentanément indisponible.");
  }
  console.info("[ia]", message.model, message.stop_reason, JSON.stringify(message.usage));
  if (message.stop_reason === "refusal") throw new AiError("Ce sujet ne peut pas être traité par le service IA.");
  return message;
}

export async function structured<S extends z.ZodType>(
  schema: S,
  params: Params & { effort: "low" | "medium" | "high" },
): Promise<z.infer<S>> {
  const { effort, ...rest } = params;
  const format = betaZodOutputFormat(schema);
  for (let attempt = 0; attempt < 2; attempt++) {
    const message = await call({
      ...rest,
      output_config: { effort, format: { type: "json_schema", schema: format.schema } },
    });
    if (message.stop_reason === "max_tokens") throw new AiError("La fiche générée dépassait la taille maximale. Réessayez.");
    const text = message.content.filter((b) => b.type === "text").at(-1);
    if (message.stop_reason === "end_turn" && text?.type === "text") {
      try {
        const parsed = schema.safeParse(JSON.parse(text.text));
        if (parsed.success) return parsed.data;
      } catch {
        // JSON illisible : on redemande une fois.
      }
    }
  }
  throw new AiError("La réponse du service IA était inexploitable. Réessayez.");
}
