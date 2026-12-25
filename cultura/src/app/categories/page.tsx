import type { Metadata } from "next";
import Link from "next/link";
import { catStyle, Glyph } from "@/components/category-art";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Catégories" };

export default async function Categories() {
  const categories = await db.category.findMany({ where: { parentId: null }, orderBy: { position: "asc" }, include: { children: { orderBy: { position: "asc" } } } });
  return (
    <div className="wrap py-12">
      <p className="eyebrow">La bibliothèque</p>
      <h1 className="mt-2 text-6xl">Catégories</h1>
      {categories.length === 0 && <p className="mt-6 text-muted">Aucune catégorie : exécutez <code>npm run db:seed</code>.</p>}
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {categories.map((c) => (
          <Link key={c.id} href={`/categories/${c.slug}`} className="cat-tile group" style={catStyle(c.slug)}>
            <Glyph slug={c.slug} className="absolute -right-6 -top-6 size-40 opacity-30 transition duration-500 group-hover:rotate-12 group-hover:opacity-60" />
            <h2 className="relative max-w-[75%] text-3xl">{c.name}</h2>
            <p className="relative mt-2 max-w-[75%] text-cream/80">{c.description}</p>
            <p className="relative mt-5 line-clamp-2 text-sm leading-relaxed text-cream/70">{c.children.map((s) => s.name).join(" · ")}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
