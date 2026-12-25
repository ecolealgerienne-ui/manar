import Link from "next/link";
import { Astrolabe } from "@/components/astrolabe";
import { catStyle, Glyph } from "@/components/category-art";
import { SearchForm } from "@/components/search-form";
import { TopicCard } from "@/components/topic-card";
import { DISCOVERY_PROMPTS } from "@/data/categories";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

const explore = (q: string) => `/explorer?q=${encodeURIComponent(q)}`;
const LEVELS = [
  ["2", "Les bases", "La définition, quelques repères et l'essentiel à retenir. Le temps d'un café."],
  ["10", "L'essentiel", "Le contexte, les personnages, les dates, des exemples et des anecdotes."],
  ["30", "Approfondi", "Un vrai dossier : analyses, débats, comparaisons et faits méconnus."],
];
// Les grandes tuiles rythment la grille.
const BIG = (i: number) => i === 0 || i === 7;
const SPAN = (i: number) => (BIG(i) ? "sm:col-span-2 lg:row-span-2" : i % 7 === 4 || i === 14 ? "sm:col-span-2" : "");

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
      <section className="starfield overflow-hidden text-cream">
        <div className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div className="rise">
            <p className="eyebrow !text-gold">{user ? `Heureux de vous revoir, ${user.name}` : "Le cabinet de curiosités"}</p>
            <h1 className="mt-4 text-5xl leading-[0.98] sm:text-7xl lg:text-[5.2rem]">
              Le monde est<br />plein de <em className="text-gold">pourquoi</em>.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-cream/75">Posez une question, choisissez votre temps : 2, 10 ou 30 minutes. La fiche arrive avec ses sources.</p>
            <div className="mt-8 text-ink"><SearchForm /></div>
            <p className="mt-5"><Link href={explore(surprise)} className="group inline-flex items-center gap-2 text-sm font-semibold text-gold">
              <Glyph slug="insolite" className="size-5 transition group-hover:rotate-90" />Surprenez-moi : <span className="underline underline-offset-4">{surprise}</span>
            </Link></p>
          </div>
          <div className="hidden sm:block"><Astrolabe /></div>
        </div>
      </section>

      <div className="overflow-hidden bg-gold py-3 text-night" aria-label="Idées de recherche">
        <div className="marquee flex w-max gap-10 px-5">
          {[false, true].map((copy) => (
            <ul key={String(copy)} aria-hidden={copy} className="flex shrink-0 gap-10">
              {DISCOVERY_PROMPTS.map((p) => (
                <li key={p} className="whitespace-nowrap font-serif text-xl italic">
                  <Link href={explore(p)} tabIndex={copy ? -1 : undefined} className="hover:underline">{p}</Link><span aria-hidden className="ml-10 not-italic">✦</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      {recent.length > 0 && (
        <section className="wrap mt-14">
          <h2 className="text-3xl">Reprendre où vous en étiez</h2>
          <div className="mt-4 flex flex-wrap gap-2">{recent.map((t) => <Link key={t.id} href={`/sujets/${t.slug}`} className="chip">{t.title}</Link>)}</div>
        </section>
      )}

      {popular.length > 0 && (
        <section className="wrap mt-16">
          <p className="eyebrow">Déjà explorées</p>
          <h2 className="mt-1 text-4xl sm:text-5xl">Les fiches les plus lues</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((t) => <TopicCard key={t.id} slug={t.slug} title={t.title} summary={t.summary} label={t.category?.name} category={t.category?.slug} />)}
          </div>
        </section>
      )}

      <section className="wrap mt-16">
        <p className="eyebrow">La bibliothèque</p>
        <h2 className="mt-1 text-4xl sm:text-5xl">Choisissez une porte</h2>
        <div className="mt-7 grid grid-flow-dense auto-rows-[minmax(11rem,auto)] gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c, i) => (
            <Link key={c.id} href={`/categories/${c.slug}`} className={`cat-tile group flex flex-col justify-end ${SPAN(i)}`} style={catStyle(c.slug)}>
              <Glyph slug={c.slug} className={`absolute -right-5 -top-5 opacity-30 transition duration-500 group-hover:rotate-12 group-hover:scale-110 group-hover:opacity-60 ${BIG(i) ? "size-64" : "size-32"}`} />
              <span className={`relative mt-14 font-serif leading-tight ${BIG(i) ? "text-4xl sm:text-5xl" : "text-2xl"}`}>{c.name}</span>
              <span className="relative mt-2 text-sm text-cream/80">{c.description}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="wrap mt-20">
        <h2 className="text-4xl sm:text-5xl">Combien de temps avez-vous ?</h2>
        <ol className="mt-7 grid gap-4 md:grid-cols-3">
          {LEVELS.map(([minutes, name, text]) => (
            <li key={minutes} className="card p-7">
              <span className="font-serif text-8xl italic leading-none text-accent">{minutes}</span><span className="ml-2 font-semibold text-muted">min</span>
              <h3 className="mt-4 text-2xl">{name}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
