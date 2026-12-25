"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { LEVELS, LEVEL_NAMES, type Level } from "@/lib/ai/schema";
import { api } from "./client";

function Form({ autoFocus }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState(useSearchParams().get("q") ?? "");
  const [level, setLevel] = useState<Level>(10);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim().length < 2) return setError("Saisissez au moins deux caractères.");
    setBusy(true);
    setError("");
    try {
      const { url, notice } = await api<{ url: string; notice?: string }>("/api/explore", "POST", { query, level });
      if (notice) sessionStorage.setItem("notice", notice);
      router.push(url);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} role="search" className="w-full text-left">
      <label htmlFor="explore" className="eyebrow mb-2 block">Explorer avec l&apos;IA</label>
      <div className="card flex flex-col gap-2 p-2 shadow-sm focus-within:border-accent sm:flex-row">
        <input id="explore" autoFocus={autoFocus} value={query} onChange={(e) => setQuery(e.target.value)} maxLength={200}
          placeholder="Un pays, une personnalité, une question…" className="min-h-12 flex-1 bg-transparent px-4 font-serif text-xl outline-none" />
        <button className="btn min-h-12" disabled={busy}>{busy ? "Analyse de la demande…" : "Explorer"}</button>
      </div>
      <fieldset className="mt-3 flex flex-wrap items-center gap-2">
        <legend className="sr-only">Temps disponible</legend>
        <span className="text-sm text-muted">J&apos;ai</span>
        {LEVELS.map((l) => (
          <label key={l} className={`chip cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-accent ${level === l ? "!border-accent !bg-accent-soft font-semibold text-accent" : ""}`}>
            <input type="radio" name="level" className="sr-only" checked={level === l} onChange={() => setLevel(l)} />
            {l} min · {LEVEL_NAMES[l]}
          </label>
        ))}
      </fieldset>
      <p role="alert" className="mt-3 text-sm font-medium text-accent empty:hidden">{error}</p>
    </form>
  );
}

export function SearchForm(props: { autoFocus?: boolean }) {
  return (
    <Suspense>
      <Form {...props} />
    </Suspense>
  );
}
