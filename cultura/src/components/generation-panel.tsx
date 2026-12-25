"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Level } from "@/lib/ai/schema";
import { api } from "./client";

type Job = { status: "RUNNING" | "DONE" | "FAILED"; step: string; level: number; error: string | null };

export function GenerationPanel({ slug, level, activeJobId, lastError }: { slug: string; level: Level; activeJobId: string | null; lastError: string | null }) {
  const router = useRouter();
  const [jobId, setJobId] = useState(activeJobId);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState(lastError ?? "");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const notice = sessionStorage.getItem("notice");
    if (notice) setError(notice);
    sessionStorage.removeItem("notice");
  }, []);

  useEffect(() => {
    if (!jobId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    const poll = async () => {
      try {
        const next = await api<Job>(`/api/jobs/${jobId}`, "GET");
        if (stopped) return;
        failures = 0;
        setJob(next);
        if (next.status === "RUNNING") timer = setTimeout(poll, 2500);
        else {
          setJobId(null);
          if (next.status === "FAILED") setError(next.error ?? "La génération a échoué.");
          router.refresh();
        }
      } catch (e) {
        if (stopped) return;
        if (++failures < 5) timer = setTimeout(poll, 5000);
        else { setJobId(null); setError((e as Error).message); }
      }
    };
    void poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, [jobId, router]);

  const start = useCallback(async () => {
    setStarting(true);
    setError("");
    try {
      const data = await api<{ jobId: string | null }>(`/api/topics/${slug}/generate`, "POST", { level });
      if (data.jobId) setJobId(data.jobId);
      else router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setStarting(false);
  }, [slug, level, router]);

  if (jobId) {
    return (
      <div className="card p-6 sm:p-10" role="status">
        <p className="eyebrow">Génération en cours{job && job.level !== level ? ` (version ${job.level} min d'abord)` : ""}</p>
        <p className="mt-3 font-serif text-2xl">{job?.step || "Préparation"}…</p>
        <div className="mt-6 space-y-3" aria-hidden>
          {[92, 100, 84, 96, 70].map((w) => <div key={w} className="h-3 animate-pulse rounded bg-line" style={{ width: `${w}%` }} />)}
        </div>
        <p className="mt-6 text-sm text-muted">La recherche et la rédaction peuvent prendre plusieurs minutes. Vous pouvez quitter cette page et revenir : le travail continue.</p>
      </div>
    );
  }
  return (
    <div className="card p-6 text-center sm:p-10">
      <p className="font-serif text-2xl">La version {level} minutes n&apos;existe pas encore.</p>
      <p className="mx-auto mt-2 max-w-md text-muted">Elle sera documentée à partir d&apos;une recherche web, puis conservée pour tous les lecteurs.</p>
      <p role="alert" className="mt-4 text-sm font-medium text-accent empty:hidden">{error}</p>
      <button type="button" className="btn mt-6" onClick={start} disabled={starting}>{starting ? "Démarrage…" : `Générer la fiche ${level} min`}</button>
    </div>
  );
}
