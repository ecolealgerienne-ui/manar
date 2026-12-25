import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { formatDate } from "@/components/sheet-view";
import { TopicCard } from "@/components/topic-card";
import { currentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Mes fiches" };

export default async function MySheets() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  const [saved, progress, history] = await Promise.all([
    db.savedTopic.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { topic: { include: { category: true } } } }),
    db.topicProgress.findMany({ where: { userId: user.id }, orderBy: { lastViewedAt: "desc" }, include: { topic: { include: { category: true } } } }),
    db.searchHistory.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30, include: { topic: true } }),
  ]);
  const groups = [
    ["Sauvegardées", saved.map((s) => s.topic), "Sauvegardez une fiche pour la retrouver ici."],
    ["Apprises", progress.filter((p) => p.status === "LEARNED").map((p) => p.topic), "Marquez une fiche « apprise » quand vous la maîtrisez."],
    ["Lues", progress.filter((p) => p.status === "READ").map((p) => p.topic), "Aucune fiche marquée comme lue."],
    ["Consultées récemment", progress.slice(0, 9).map((p) => p.topic), "Aucune consultation pour l'instant."],
  ] as const;

  return (
    <div className="wrap py-12">
      <h1 className="text-5xl">Mes fiches</h1>
      {groups.map(([title, topics, empty]) => (
        <section key={title} className="mt-12">
          <h2 className="text-3xl">{title} <span className="text-muted">({topics.length})</span></h2>
          {topics.length === 0
            ? <p className="mt-3 text-muted">{empty}</p>
            : <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{topics.map((t) => <TopicCard key={t.id} slug={t.slug} title={t.title} summary={t.summary} category={t.category?.slug} label={t.category?.name} />)}</div>}
        </section>
      ))}
      <section className="mt-12">
        <h2 className="text-3xl">Historique des recherches</h2>
        {history.length === 0 ? <p className="mt-3 text-muted">Vos recherches apparaîtront ici.</p> : (
          <ul className="card mt-5 divide-y divide-line">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-2 px-5 py-3 text-sm">
                <Link href={`/sujets/${h.topic.slug}`} className="font-medium hover:text-accent">{h.query}</Link>
                <span className="text-muted">{formatDate(h.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
