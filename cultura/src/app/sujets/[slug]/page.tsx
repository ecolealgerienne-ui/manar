import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catStyle, Glyph } from "@/components/category-art";
import { GenerationPanel } from "@/components/generation-panel";
import { SheetActions } from "@/components/sheet-actions";
import { formatDate, SheetView } from "@/components/sheet-view";
import { isLevel, LEVELS, LEVEL_NAMES, type Level, type SheetContent } from "@/lib/ai/schema";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { runningJob } from "@/lib/topics";
import { queryKey } from "@/lib/text";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ niveau?: string }> };

const find = async (slug: string) =>
  db.topic.findUnique({ where: { slug: decodeURIComponent(slug) }, include: { category: true, sheets: true, sources: { orderBy: { number: "asc" } } } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = await find((await params).slug);
  return { title: topic?.title ?? "Sujet introuvable", description: topic?.summary };
}

const DISCLAIMERS = {
  MEDICINE: "Information éducative : elle ne remplace pas l'avis d'un professionnel de santé. En cas d'urgence, contactez les secours.",
  LAW: "Information éducative : le droit évolue et chaque situation est particulière. Consultez les textes officiels ou un professionnel.",
  FINANCE: "Information éducative : ceci n'est pas un conseil en investissement ni un conseil financier personnalisé.",
} as const;

export default async function TopicPage({ params, searchParams }: Props) {
  const topic = await find((await params).slug);
  if (!topic) notFound();
  const user = await currentUser();
  const [saved, progress, job] = await Promise.all([
    user ? db.savedTopic.findUnique({ where: { userId_topicId: { userId: user.id, topicId: topic.id } } }) : null,
    user ? db.topicProgress.findUnique({ where: { userId_topicId: { userId: user.id, topicId: topic.id } } }) : null,
    runningJob(topic.id),
  ]);
  const asked = Number((await searchParams).niveau ?? progress?.lastLevel ?? 2);
  const level: Level = isLevel(asked) ? asked : 2;
  const sheet = topic.sheets.find((s) => s.level === level);
  const content = sheet?.content as SheetContent | undefined;
  // Un échec survenu avant l'affichage de la page doit rester visible.
  const last = sheet || job ? null : await db.generationJob.findFirst({ where: { topicId: topic.id, level }, orderBy: { createdAt: "desc" } });
  const lastError = last?.status === "FAILED" ? last.error : null;

  const relatedTitles = content?.related.map((r) => r.title) ?? [];
  const aliases = relatedTitles.length
    ? await db.topicAlias.findMany({ where: { key: { in: relatedTitles.map(queryKey) } }, include: { topic: true } })
    : [];
  const byKey = new Map(aliases.map((a) => [a.key, `/sujets/${a.topic.slug}`]));
  const related = new Map(relatedTitles.flatMap((t) => (byKey.has(queryKey(t)) ? [[t, byKey.get(queryKey(t))!] as const] : [])));

  // Seules les sources citées par cette version sont listées, sinon toutes celles consultées.
  const cited = new Set(content ? [...content.sections, ...content.keyDates, ...content.keyFigures, ...content.debates].flatMap((x) => x.sourceNumbers) : []);
  const sources = cited.size ? topic.sources.filter((s) => cited.has(s.number)) : topic.sources;

  return (
    <>
    <div aria-hidden className="reading-bar" />
    <header className="relative overflow-hidden bg-[var(--cat)] pb-10 pt-12 text-cream sm:pt-16" style={catStyle(topic.category?.slug)}>
      <Glyph slug={topic.category?.slug} className="spin-slow absolute -right-16 -top-16 size-80 opacity-20" />
      <div className="wrap rise relative max-w-3xl">
      <p className="eyebrow !text-gold">{topic.category ? <Link href={`/categories/${topic.category.slug}`}>{topic.category.name}</Link> : "Culture générale"}</p>
      <h1 className="mt-3 text-5xl sm:text-7xl">{topic.title}</h1>
      </div>
    </header>
    <div className="wrap max-w-3xl pb-10">

      <nav aria-label="Niveau de lecture" className="sticky top-0 z-10 -mx-5 grid grid-cols-3 gap-2 border-b border-line bg-paper/95 px-5 py-3 backdrop-blur sm:mx-0 sm:px-0">
        {LEVELS.map((l) => {
          const existing = topic.sheets.find((s) => s.level === l);
          return (
            <Link key={l} href={`/sujets/${topic.slug}?niveau=${l}`} scroll={false} aria-current={l === level ? "page" : undefined}
              className={`rounded-2xl border-2 px-3 py-2 transition ${l === level ? "border-accent bg-accent text-accent-ink shadow-lg" : "border-line bg-surface hover:-translate-y-0.5 hover:border-accent"}`}>
              <span className="block font-serif text-2xl italic sm:text-3xl">{l} min</span>
              <span className="block text-xs opacity-80">{LEVEL_NAMES[l]}{existing ? "" : " · à générer"}</span>
            </Link>
          );
        })}
      </nav>

      {topic.sensitivity !== "NONE" && <p className="card mt-6 border-accent p-4 text-sm">{DISCLAIMERS[topic.sensitivity]}</p>}

      <div className="mt-8">
        {sheet && content ? (
          <>
            <p className="mb-4 text-sm text-muted">Lecture : environ {sheet.readingMinutes} min · Rédigée le {formatDate(sheet.generatedAt)} à partir de {sources.length} source{sources.length > 1 ? "s" : ""}</p>
            <SheetActions key={level} slug={topic.slug} level={level} signedIn={Boolean(user)} saved={Boolean(saved)} status={progress?.status ?? null} />
            <div className="mt-8"><SheetView sheet={content} sources={sources} related={related} /></div>
          </>
        ) : (
          <GenerationPanel key={`${level}:${job?.id ?? ""}`} slug={topic.slug} level={level} activeJobId={job?.id ?? null} lastError={lastError} />
        )}
      </div>
    </div>
    </>
  );
}
