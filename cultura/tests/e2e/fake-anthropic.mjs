// FAUX service Anthropic, réservé aux tests : il ne fournit aucune connaissance réelle.
import { createServer } from "node:http";

const usage = { input_tokens: 1, output_tokens: 1 };
export const requests = [];

function sheetFor(minutes) {
  return {
    summary: `Fiche d'essai ${minutes} min.`,
    introduction: `Texte d'essai du niveau ${minutes} minutes.`,
    sections: [{ heading: `Rubrique d'essai ${minutes}`, certainty: "controverse", paragraphs: ["Paragraphe d'essai."], bullets: ["Point d'essai"], analogy: "Analogie d'essai.", sourceNumbers: [1, 42] }],
    keyDates: [{ display: "1900", year: 1900, approximate: true, label: "Date d'essai", sourceNumbers: [2] }],
    keyFigures: [{ label: "Chiffre d'essai", value: "12", asOf: "2024", sourceNumbers: [1] }],
    people: [{ name: "Personne Fictive", role: "Rôle d'essai" }],
    process: { title: "Schéma d'essai", steps: [{ label: "Étape 1", detail: "a" }, { label: "Étape 2", detail: "b" }] },
    debates: [], keyPoints: ["Retenir ceci."], related: [{ title: "Sujet Voisin", relation: "lié" }],
  };
}

const searchBlocks = [
  { type: "server_tool_use", id: "srvtoolu_1", name: "web_search", input: { query: "essai" } },
  { type: "web_search_tool_result", tool_use_id: "srvtoolu_1", content: [
    { type: "web_search_result", url: "https://source-un.example/page", title: "Source d'essai un", page_age: "1 janvier 2024", encrypted_content: "x" },
    { type: "web_search_result", url: "https://source-deux.example/page", title: "Source d'essai deux", page_age: null, encrypted_content: "y" },
  ] },
];
const notesBlock = { type: "text", text: "Note d'essai.", citations: ["un", "deux"].map((n) => ({
  type: "web_search_result_location", url: `https://source-${n}.example/page`, title: n, cited_text: "c", encrypted_index: "i",
})) };

function reply(body) {
  const user = JSON.stringify(body.messages);
  const system = String(body.system);
  if (body.tools) {
    // Première réponse en pause pour vérifier la reprise.
    return body.messages.length === 1 ? { blocks: searchBlocks, stop: "pause_turn" } : { blocks: [notesBlock], stop: "end_turn" };
  }
  if (system.startsWith("Tu classes")) {
    const query = body.messages[0].content.match(/<demande>(.*)<\/demande>/s)[1];
    const accepted = !query.includes("interdit");
    return { blocks: [{ type: "text", text: JSON.stringify({ accepted, refusalReason: accepted ? null : "Hors sujet (essai).", title: query.includes("panne") ? "Sujet En Panne" : "Sujet d'essai", kind: "CONCEPT", categorySlug: "sciences", sensitivity: "MEDICINE" }) }], stop: "end_turn" };
  }
  if (user.includes("Sujet En Panne")) return { status: 500 };
  const minutes = user.includes("Niveau « Approfondi") ? 30 : user.includes("Niveau « L'essentiel") ? 10 : 2;
  return { blocks: [{ type: "text", text: JSON.stringify(sheetFor(minutes)) }], stop: "end_turn" };
}

function stream(res, body, { blocks, stop }) {
  res.writeHead(200, { "content-type": "text/event-stream" });
  const send = (event) => res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
  send({ type: "message_start", message: { id: "msg_test", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage } });
  blocks.forEach((block, index) => {
    if (block.type === "text") {
      send({ type: "content_block_start", index, content_block: { type: "text", text: "", citations: null } });
      for (const citation of block.citations ?? []) send({ type: "content_block_delta", index, delta: { type: "citations_delta", citation } });
      send({ type: "content_block_delta", index, delta: { type: "text_delta", text: block.text } });
    } else {
      send({ type: "content_block_start", index, content_block: block });
    }
    send({ type: "content_block_stop", index });
  });
  send({ type: "message_delta", delta: { stop_reason: stop, stop_sequence: null }, usage });
  send({ type: "message_stop" });
  res.end();
}

export function startFake(port) {
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw);
      requests.push(body);
      const answer = reply(body);
      if (answer.status) {
        res.writeHead(400, { "content-type": "application/json" });
        return res.end(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "panne simulée" } }));
      }
      stream(res, body, answer);
    });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}
