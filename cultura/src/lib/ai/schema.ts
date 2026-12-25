import { z } from "zod";

export const LEVELS = [2, 10, 30] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_NAMES: Record<Level, string> = { 2: "Les bases", 10: "L'essentiel", 30: "Approfondi" };
export const isLevel = (n: number): n is Level => (LEVELS as readonly number[]).includes(n);

export const CERTAINTIES = ["etabli", "theorie", "hypothese", "interpretation", "controverse"] as const;
export const KINDS = ["PERSON", "EVENT", "PLACE", "COUNTRY", "CONCEPT", "SCIENCE", "WORK", "ORGANIZATION", "OTHER"] as const;

export const intakeSchema = z.object({
  accepted: z.boolean(),
  refusalReason: z.string().nullable(),
  title: z.string(),
  kind: z.enum(KINDS),
  categorySlug: z.string(),
  sensitivity: z.enum(["NONE", "MEDICINE", "LAW", "FINANCE"]),
});
export type Intake = z.infer<typeof intakeSchema>;

const sourceNumbers = z.array(z.number().int());

export const sheetSchema = z.object({
  summary: z.string(),
  introduction: z.string(),
  sections: z.array(
    z.object({
      heading: z.string(),
      certainty: z.enum(CERTAINTIES),
      paragraphs: z.array(z.string()),
      bullets: z.array(z.string()),
      analogy: z.string().nullable(),
      sourceNumbers,
    }),
  ),
  keyDates: z.array(z.object({ display: z.string(), year: z.number().int().nullable(), approximate: z.boolean(), label: z.string(), sourceNumbers })),
  keyFigures: z.array(z.object({ label: z.string(), value: z.string(), asOf: z.string().nullable(), sourceNumbers })),
  people: z.array(z.object({ name: z.string(), role: z.string() })),
  process: z.object({ title: z.string(), steps: z.array(z.object({ label: z.string(), detail: z.string() })) }).nullable(),
  debates: z.array(z.object({ question: z.string(), certainty: z.enum(CERTAINTIES), positions: z.array(z.string()), sourceNumbers })),
  keyPoints: z.array(z.string()),
  related: z.array(z.object({ title: z.string(), relation: z.string() })),
});
export type SheetContent = z.infer<typeof sheetSchema>;

/** Retire les références vers des sources inexistantes. */
export function cleanSheet(sheet: SheetContent, validNumbers: Set<number>): SheetContent {
  const keep = <T extends { sourceNumbers: number[] }>(item: T): T => ({
    ...item,
    sourceNumbers: [...new Set(item.sourceNumbers.filter((n) => validNumbers.has(n)))].sort((a, b) => a - b),
  });
  return {
    ...sheet,
    sections: sheet.sections.filter((s) => s.paragraphs.length || s.bullets.length).map(keep),
    keyDates: sheet.keyDates.map(keep),
    keyFigures: sheet.keyFigures.map(keep),
    debates: sheet.debates.map(keep),
    related: sheet.related.slice(0, 8),
  };
}

export function readingMinutes(sheet: SheetContent): number {
  const text = [
    sheet.introduction,
    ...sheet.sections.flatMap((s) => [s.heading, ...s.paragraphs, ...s.bullets, s.analogy ?? ""]),
    ...sheet.keyDates.map((d) => `${d.display} ${d.label}`),
    ...sheet.keyFigures.map((f) => `${f.label} ${f.value}`),
    ...sheet.people.map((p) => `${p.name} ${p.role}`),
    ...(sheet.process?.steps.map((s) => `${s.label} ${s.detail}`) ?? []),
    ...sheet.debates.flatMap((d) => [d.question, ...d.positions]),
    ...sheet.keyPoints,
  ].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}
