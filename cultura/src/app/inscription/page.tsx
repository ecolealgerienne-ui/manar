import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Créer un compte" };

export default async function Page() {
  if (await currentUser()) redirect("/mes-fiches");
  return (
    <div className="wrap max-w-md py-12">
      <h1 className="text-4xl">Créer un compte</h1>
      <AuthForm mode="register" />
      <p className="mt-4 text-sm">Déjà inscrit ? <Link href="/connexion" className="font-semibold text-accent underline">Se connecter</Link></p>
    </div>
  );
}
