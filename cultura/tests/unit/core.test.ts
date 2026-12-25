import { describe, expect, it } from "vitest";
import { cleanSheet, readingMinutes, type SheetContent } from "@/lib/ai/schema";
import { extractResearch } from "@/lib/ai/sources";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { isHttpUrl, queryKey, slugify } from "@/lib/text";

const sheet: SheetContent = {
  summary: "", introduction: "Un texte court.",
  sections: [
    { heading: "A", certainty: "etabli", paragraphs: ["x"], bullets: [], analogy: null, sourceNumbers: [2, 99, 2, 1] },
    { heading: "Vide", certainty: "etabli", paragraphs: [], bullets: [], analogy: null, sourceNumbers: [] },
  ],
  keyDates: [], keyFigures: [], people: [], process: null, debates: [], keyPoints: [], related: [],
};

describe("texte", () => {
  it("rapproche des formulations équivalentes", () => {
    expect(queryKey("Qui était Marie Curie ?")).toBe(queryKey("  marie CURIE"));
    expect(queryKey("Explique-moi les trous noirs.")).toBe("trous noirs");
  });
  it("fabrique des identifiants lisibles", () => expect(slugify("Cléopâtre VII (Égypte)")).toBe("cleopatre-vii-egypte"));
  it("n'accepte que les liens web", () => {
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("https://example.org")).toBe(true);
  });
});

describe("fiches", () => {
  it("retire les références inexistantes et les rubriques vides", () => {
    const clean = cleanSheet(sheet, new Set([1, 2]));
    expect(clean.sections).toHaveLength(1);
    expect(clean.sections[0].sourceNumbers).toEqual([1, 2]);
  });
  it("estime la lecture à partir du contenu réel", () => {
    expect(readingMinutes(sheet)).toBe(1);
    expect(readingMinutes({ ...sheet, introduction: "mot ".repeat(2100) })).toBe(10);
  });
});

describe("sources", () => {
  const blocks = [
    { type: "web_search_tool_result", tool_use_id: "t", content: [
      { type: "web_search_result", url: "https://a.example/1", title: "A", page_age: "2024", encrypted_content: "" },
      { type: "web_search_result", url: "javascript:alert(1)", title: "piège", page_age: null, encrypted_content: "" },
    ] },
    { type: "text", text: "Fait.", citations: [
      { type: "web_search_result_location", url: "https://a.example/1", title: "A", cited_text: "", encrypted_index: "" },
      { type: "web_search_result_location", url: "https://inventee.example", title: "Inventée", cited_text: "", encrypted_index: "" },
    ] },
  ] as never;

  it("ne retient que les liens renvoyés par les outils", () => {
    const { sources, notes } = extractResearch(blocks, [], 10);
    expect(sources.map((s) => s.url)).toEqual(["https://a.example/1"]);
    expect(notes).toBe("Fait. [1]");
  });
  it("conserve la numérotation déjà attribuée", () => {
    const { sources } = extractResearch(blocks, [{ url: "https://old.example", number: 7 }], 10);
    expect(sources[0].number).toBe(8);
  });
});

describe("mots de passe", () => {
  it("hache avec un sel et vérifie", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("autre", hash)).toBe(false);
  });
});
