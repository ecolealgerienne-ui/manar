import Link from "next/link";

export function TopicCard({ slug, title, summary, label }: { slug: string; title: string; summary: string; label?: string }) {
  return (
    <Link href={`/sujets/${slug}`} className="card-link">
      {label && <span className="eyebrow">{label}</span>}
      <span className="mt-1 block font-serif text-2xl">{title}</span>
      <span className="mt-2 line-clamp-3 text-sm text-muted">{summary || "Fiche en préparation."}</span>
    </Link>
  );
}
