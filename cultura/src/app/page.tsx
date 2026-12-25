import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { TopicCard } from "@/components/topic-card";
import { DISCOVERY_PROMPTS } from "@/data/categories";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function Home() {
  const user = await currentUser();
  const [categories, popular, searches] = await Promise.all([
    db.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" } }),
    db.topic.findMany({ where: { sheets: { some: {} } }, orderBy: [{ viewCount: "desc" }, { createdAt: "desc" }], take: 6, include: { category: true } }),
    user ? db.searchHistory.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30, include: { topic: true } }) : [],
  ]);
  const recent = [...new Map(searches.map((s) => [s.topicId, s.topic])).values()].slice(0, 8);
  const surprise = DISCOVERY_PROMPTS[Math.floor(Math.random() * DISCOVERY_PROMPTS.length)];

  return (
    <>
      <section className="wrap py-14 text-center sm:py-24">
        <p className="eyebrow">{user ? `Heureux de vous revoir, ${user.name}` : "Bienvenue"}</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-5xl leading-[1.05] sm:text-7xl">Une curiosité suffit pour <em>comprendre</em>.</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted">Des fiches documentées et sourcées, en 2, 10 ou 30 minutes.</p>
        <div className="mx-auto mt-10 max-w-2xl"><SearchForm /></div>
        <p className="mt-6 text-sm text-muted">Découverte au hasard : <Link href={`/explorer?q=${encodeURIComponent(surprise)}`} className="font-semibold text-accent underline">{surprise}</Link></p>
      </section>

      {recent.length > 0 && (
        <section className="wrap mb-14">
          <h2 className="text-2xl">Vos dernières recherches</h2>
          <div className="mt-4 flex flex-wrap gap-2">{recent.map((t) => <Link key={t.id} href={`/sujets/${t.slug}`} className="chip">{t.title}</Link>)}</div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="wrap mb-16">
          <h2 className="text-3xl">Les fiches les plus consultées</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((t) => <TopicCard key={t.id} slug={t.slug} title={t.title} summary={t.summary} label={t.category?.name} />)}
          </div>
        </section>
      )}

      <section className="wrap">
        <h2 className="text-3xl">La bibliothèque</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c, i) => (
            <Link key={c.id} href={`/categories/${c.slug}`} className="card-link">
              <span className="eyebrow">{String(i + 1).padStart(2, "0")}</span>
              <span className="mt-1 block font-serif text-2xl">{c.name}</span>
              <span className="mt-1 block text-sm text-muted">{c.description}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
