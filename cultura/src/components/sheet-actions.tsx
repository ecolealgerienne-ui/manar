"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Level } from "@/lib/ai/schema";
import { api } from "./client";

type Status = "VIEWED" | "READ" | "LEARNED";

export function SheetActions({ slug, level, signedIn, saved, status }: { slug: string; level: Level; signedIn: boolean; saved: boolean; status: Status | null }) {
  const router = useRouter();
  const [isSaved, setSaved] = useState(saved);
  const [current, setStatus] = useState(status);
  const [error, setError] = useState("");

  // Consultation enregistrée, et position de lecture mémorisée par niveau.
  useEffect(() => {
    void api(`/api/topics/${slug}/progress`, "PUT", { level }).catch(() => {});
    const key = `scroll:${slug}:${level}`;
    const previous = Number(localStorage.getItem(key));
    if (previous > 0) window.scrollTo({ top: previous, behavior: "instant" });
    let timer: ReturnType<typeof setTimeout>;
    const remember = () => {
      clearTimeout(timer);
      timer = setTimeout(() => localStorage.setItem(key, String(Math.round(window.scrollY))), 200);
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => { clearTimeout(timer); window.removeEventListener("scroll", remember); };
  }, [slug, level]);

  const run = async (fn: () => Promise<void>) => {
    setError("");
    try { await fn(); router.refresh(); } catch (e) { setError((e as Error).message); }
  };
  const mark = (value: Status) => run(async () => {
    const next = current === value ? "VIEWED" : value;
    await api(`/api/topics/${slug}/progress`, "PUT", { level, status: next });
    setStatus(next);
  });

  if (!signedIn) {
    return <p className="text-sm text-muted"><Link href="/connexion" className="font-semibold text-accent underline">Connectez-vous</Link> pour sauvegarder cette fiche et suivre votre progression.</p>;
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={isSaved ? "btn" : "btn-ghost"} aria-pressed={isSaved}
          onClick={() => run(async () => { await api(`/api/topics/${slug}/saved`, "PUT", { saved: !isSaved }); setSaved(!isSaved); })}>
          {isSaved ? "★ Sauvegardée" : "☆ Sauvegarder"}
        </button>
        <button type="button" className={current === "READ" ? "btn" : "btn-ghost"} aria-pressed={current === "READ"} onClick={() => mark("READ")}>Lue</button>
        <button type="button" className={current === "LEARNED" ? "btn" : "btn-ghost"} aria-pressed={current === "LEARNED"} onClick={() => mark("LEARNED")}>Apprise</button>
      </div>
      <p role="alert" className="mt-2 text-sm text-accent empty:hidden">{error}</p>
    </div>
  );
}
