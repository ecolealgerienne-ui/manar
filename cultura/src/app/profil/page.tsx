import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/logout-button";
import { formatDate } from "@/components/sheet-view";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Profil" };

export default async function Profile() {
  const user = await currentUser();
  if (!user) redirect("/connexion");
  return (
    <div className="wrap max-w-xl py-12">
      <h1 className="text-5xl">{user.name}</h1>
      <p className="mt-3 text-muted">{user.email}<br />Membre depuis le {formatDate(user.createdAt)}</p>
      <div className="mt-8"><LogoutButton /></div>
    </div>
  );
}
