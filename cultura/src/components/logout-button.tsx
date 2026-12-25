"use client";
import { useRouter } from "next/navigation";
import { api } from "./client";

export function LogoutButton() {
  const router = useRouter();
  return (
    <button type="button" className="btn-ghost" onClick={async () => { await api("/api/auth/logout", "POST"); router.push("/"); router.refresh(); }}>
      Se déconnecter
    </button>
  );
}
