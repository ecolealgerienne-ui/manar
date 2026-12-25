import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Catégories" };

export default async function Categories() {
  const categories = await db.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, include: { children: { orderBy: { position: "asc" } } } });
  return (
    <div className="wrap py-12">
      <h1 className="text-5xl">Catégories</h1>
      {categories.length === 0 && <p className="mt-6 text-muted">Aucune catégorie : exécutez <code>npm run db:seed</code>.</p>}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {categories.map((c) => (
          <section key={c.id} className="card p-6">
            <h2 className="text-2xl"><Link href={`/categories/${c.slug}`} className="hover:text-accent">{c.name}</Link></h2>
            <p className="mt-1 text-sm text-muted">{c.description}</p>
            <p className="mt-3 text-sm leading-relaxed">{c.children.map((s) => s.name).join(" · ")}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
