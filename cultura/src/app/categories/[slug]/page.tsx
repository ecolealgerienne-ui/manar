import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catStyle, Glyph } from "@/components/category-art";
import { TopicCard } from "@/components/topic-card";
import { db } from "@/lib/db";

type Props = { params: Promise<{ slug: string }> };
const find = (slug: string) => db.category.findUnique({ where: { slug }, include: { parent: true, children: { orderBy: { position: "asc" } } } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await find((await params).slug))?.name ?? "Catégorie" };
}

export default async function CategoryPage({ params }: Props) {
  const category = await find((await params).slug);
  if (!category) notFound();
  // Les fiches sont rattachées à la catégorie principale ; la sous-catégorie sert de porte d'entrée à la recherche.
  const rootId = category.parentId ?? category.id;
  const topics = await db.topic.findMany({ where: { categoryId: rootId, sheets: { some: {} } }, orderBy: { title: "asc" }, take: 200 });

  const root = category.parent?.slug ?? category.slug;
  return (
    <>
    <header className="relative overflow-hidden bg-[var(--cat)] py-12 text-cream sm:py-16" style={catStyle(root)}>
      <Glyph slug={root} className="absolute -right-10 -top-6 size-72 opacity-25" />
      <div className="wrap relative">
      <p className="eyebrow !text-gold"><Link href="/categories">Catégories</Link>{category.parent && <> / <Link href={`/categories/${category.parent.slug}`}>{category.parent.name}</Link></>}</p>
      <h1 className="mt-2 text-5xl sm:text-7xl">{category.name}</h1>
      <p className="mt-3 text-lg text-cream/80">{category.description}</p>
      </div>
    </header>
    <div className="wrap py-10">
      {category.parent && <Link className="btn mt-6" href={`/explorer?q=${encodeURIComponent(category.name)}`}>Explorer « {category.name} » avec l&apos;IA</Link>}
      {category.children.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {category.children.map((c) => <Link key={c.id} href={`/explorer?q=${encodeURIComponent(c.name)}`} className="chip">{c.name}</Link>)}
        </div>
      )}
      <h2 className="mt-12 text-3xl">Fiches disponibles{category.parent ? ` en ${category.parent.name}` : ""}</h2>
      {topics.length === 0
        ? <p className="mt-4 text-muted">Aucune fiche pour l&apos;instant. Lancez une recherche pour créer la première.</p>
        : <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{topics.map((t) => <TopicCard key={t.id} slug={t.slug} title={t.title} summary={t.summary} category={root} />)}</div>}
    </div>
    </>
  );
}
