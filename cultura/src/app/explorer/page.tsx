import type { Metadata } from "next";
import Link from "next/link";
import { SearchForm } from "@/components/search-form";
import { DISCOVERY_PROMPTS } from "@/data/categories";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "Explorer avec l'IA" };

export default async function Explorer({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return (
    <div className="wrap max-w-3xl py-12">
      <p className="eyebrow">Explorer avec l&apos;IA</p>
      <h1 className="mt-2 text-5xl sm:text-6xl">Que voulez-vous <em className="text-accent">comprendre</em> ?</h1>
      {!env.aiConfigured && (
        <p className="card mt-6 border-accent p-4 text-sm">La génération de nouvelles fiches est désactivée : la clé <code>ANTHROPIC_API_KEY</code> n&apos;est pas configurée sur ce serveur. Les fiches existantes restent consultables.</p>
      )}
      <div className="mt-8"><SearchForm key={q} autoFocus /></div>
      <h2 className="mt-12 text-2xl">Quelques idées</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {DISCOVERY_PROMPTS.map((p) => <Link key={p} href={`/explorer?q=${encodeURIComponent(p)}`} className="chip">{p}</Link>)}
      </div>
    </div>
  );
}
