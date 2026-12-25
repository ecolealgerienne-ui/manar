"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const register = mode === "register";

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/api/auth/${mode}`, "POST", Object.fromEntries(new FormData(event.currentTarget)));
      router.push("/mes-fiches");
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card mt-6 space-y-4 p-6">
      {register && <label className="block text-sm font-medium">Prénom ou pseudonyme<input name="name" required maxLength={60} autoComplete="name" className="field mt-1" /></label>}
      <label className="block text-sm font-medium">Adresse e-mail<input name="email" type="email" required autoComplete="email" className="field mt-1" /></label>
      <label className="block text-sm font-medium">Mot de passe
        <input name="password" type="password" required minLength={register ? 10 : 1} maxLength={200} autoComplete={register ? "new-password" : "current-password"} className="field mt-1" />
        {register && <span className="mt-1 block text-xs font-normal text-muted">10 caractères minimum.</span>}
      </label>
      <p role="alert" className="text-sm font-medium text-accent empty:hidden">{error}</p>
      <button className="btn w-full" disabled={busy}>{busy ? "Un instant…" : register ? "Créer mon compte" : "Se connecter"}</button>
    </form>
  );
}
