"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap max-w-xl py-20 text-center">
      <h1 className="text-4xl">Quelque chose s&apos;est mal passé</h1>
      <p className="mt-3 text-muted">Le service est peut-être momentanément indisponible.</p>
      <button type="button" className="btn mt-6" onClick={reset}>Réessayer</button>
    </div>
  );
}
