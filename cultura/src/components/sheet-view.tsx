import Link from "next/link";
import type { SheetContent } from "@/lib/ai/schema";

export type SourceRow = { number: number; url: string; title: string; publisher: string; pageAge: string | null; accessedAt: Date };

const CERTAINTY: Record<string, string> = { theorie: "Théorie", hypothese: "Hypothèse", interpretation: "Interprétation", controverse: "Débat / controverse" };
export const formatDate = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(d);

function Refs({ numbers }: { numbers: number[] }) {
  return numbers.map((n) => (
    <sup key={n}><a href={`#source-${n}`} className="ml-0.5 font-sans text-[0.7rem] font-semibold text-accent" aria-label={`Source ${n}`}>[{n}]</a></sup>
  ));
}

function Badge({ certainty }: { certainty: string }) {
  return CERTAINTY[certainty] ? <span className="ml-3 inline-block rounded-full bg-accent-soft px-2.5 py-0.5 align-middle font-sans text-xs font-semibold text-accent">{CERTAINTY[certainty]}</span> : null;
}

export function SheetView({ sheet, sources, related }: { sheet: SheetContent; sources: SourceRow[]; related: Map<string, string> }) {
  const used = sources;
  return (
    <article className="prose-sheet">
      <p className="lede !mt-0 !text-2xl italic">{sheet.introduction}</p>

      {sheet.keyFigures.length > 0 && (
        <dl className="mt-8 grid gap-3 sm:grid-cols-2">
          {sheet.keyFigures.map((f) => (
            <div key={f.label} className="card border-t-4 border-t-accent p-5">
              <dt className="text-sm text-muted">{f.label}</dt>
              <dd className="mt-1 font-serif text-4xl italic">{f.value}<Refs numbers={f.sourceNumbers} /></dd>
              {f.asOf && <dd className="mt-1 text-xs text-muted">Référence : {f.asOf}</dd>}
            </div>
          ))}
        </dl>
      )}

      {sheet.sections.map((s, i) => (
        <section key={i} className="mt-14">
          <span aria-hidden className="font-serif text-6xl italic leading-none text-accent/35">{String(i + 1).padStart(2, "0")}</span>
          <h2 className="mt-1 text-4xl">{s.heading}<Badge certainty={s.certainty} /></h2>
          {s.paragraphs.map((p, j) => <p key={j}>{p}{j === s.paragraphs.length - 1 && <Refs numbers={s.sourceNumbers} />}</p>)}
          {s.bullets.length > 0 && <ul>{s.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
          {!s.paragraphs.length && <Refs numbers={s.sourceNumbers} />}
          {s.analogy && <aside className="mt-5 border-l-2 border-accent bg-accent-soft/50 px-5 py-3"><p className="!mt-0"><span className="eyebrow block">Pour se représenter</span>{s.analogy}</p></aside>}
        </section>
      ))}

      {sheet.process && sheet.process.steps.length > 0 && (
        <figure className="mt-12">
          <figcaption><h2 className="text-3xl">{sheet.process.title}</h2></figcaption>
          <ol className="mt-5">
            {sheet.process.steps.map((step, i) => (
              <li key={i} className="relative pb-4 pl-14">
                <span className="absolute left-0 top-2 grid size-9 place-items-center rounded-full bg-accent font-semibold text-accent-ink">{i + 1}</span>
                {i < sheet.process!.steps.length - 1 && <span aria-hidden className="absolute bottom-0 left-[1.1rem] top-11 w-px bg-line" />}
                <div className="card p-4"><strong>{step.label}</strong><span className="block text-muted">{step.detail}</span></div>
              </li>
            ))}
          </ol>
        </figure>
      )}

      {sheet.keyDates.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Dates clés</h2>
          <ol className="mt-5 border-l border-line">
            {sheet.keyDates.map((d, i) => (
              <li key={i} className="relative pb-5 pl-6">
                <span aria-hidden className="absolute -left-[5px] top-2 size-[9px] rounded-full bg-accent" />
                <span className="block font-serif text-xl text-accent">{d.approximate && !/vers|environ|av\.? /i.test(d.display) ? "vers " : ""}{d.display}</span>
                <span>{d.label}<Refs numbers={d.sourceNumbers} /></span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {sheet.people.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Personnages importants</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {sheet.people.map((p, i) => (
              <Link key={i} href={`/explorer?q=${encodeURIComponent(p.name)}`} className="card-link !p-4">
                <span className="block font-serif text-xl">{p.name}</span><span className="text-sm text-muted">{p.role}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {sheet.debates.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Ce qui se discute</h2>
          {sheet.debates.map((d, i) => (
            <div key={i} className="card mt-4 p-5">
              <h3 className="text-xl">{d.question}<Badge certainty={d.certainty} /><Refs numbers={d.sourceNumbers} /></h3>
              <ul>{d.positions.map((p, j) => <li key={j}>{p}</li>)}</ul>
            </div>
          ))}
        </section>
      )}

      {sheet.keyPoints.length > 0 && (
        <section className="starfield mt-14 rounded-3xl px-7 py-8 text-cream">
          <h2 className="text-3xl">Ce qu&apos;il faut retenir</h2>
          <ul className="marker:!text-gold">{sheet.keyPoints.map((p, i) => <li key={i}>{p}</li>)}</ul>
        </section>
      )}

      {sheet.related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-3xl">Pour continuer</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {sheet.related.map((r, i) => (
              <Link key={i} title={r.relation} className="chip" href={related.get(r.title) ?? `/explorer?q=${encodeURIComponent(r.title)}`}>{r.title}</Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-12 border-t border-line pt-8">
        <h2 className="text-2xl">Sources et références</h2>
        <ol className="mt-4 space-y-3 text-sm">
          {used.map((s) => (
            <li key={s.number} id={`source-${s.number}`} className="scroll-mt-24 break-words">
              <span className="font-semibold">[{s.number}]</span> {s.publisher} — <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-accent underline">{s.title}</a>
              <span className="block text-muted">{s.pageAge ? `Page datée : ${s.pageAge} · ` : ""}Consultée le {formatDate(s.accessedAt)}</span>
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
