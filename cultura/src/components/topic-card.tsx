import Link from "next/link";
import { catStyle, Glyph } from "./category-art";

export function TopicCard({ slug, title, summary, label, category }: { slug: string; title: string; summary: string; label?: string; category?: string | null }) {
  return (
    <Link href={`/sujets/${slug}`} className="card group block overflow-hidden transition hover:-translate-y-1 hover:shadow-xl" style={catStyle(category)}>
      <span className="relative block h-24 overflow-hidden bg-[var(--cat)] text-cream">
        <Glyph slug={category} className="absolute -bottom-6 right-3 size-28 opacity-50 transition duration-500 group-hover:-rotate-12 group-hover:scale-110" />
        {label && <span className="absolute left-5 top-4 max-w-[65%] text-xs font-bold uppercase tracking-widest">{label}</span>}
      </span>
      <span className="block p-5">
        <span className="block font-serif text-2xl">{title}</span>
        <span className="mt-2 line-clamp-3 text-sm text-muted">{summary || "Fiche en préparation."}</span>
      </span>
    </Link>
  );
}
