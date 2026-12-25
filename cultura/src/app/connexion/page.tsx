import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { currentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Connexion" };

export default async function Page() {
  if (await currentUser()) redirect("/mes-fiches");
  return (
    <div className="wrap max-w-md py-12">
      <h1 className="text-4xl">Connexion</h1>
      <AuthForm mode="login" />
      <p className="mt-4 text-sm">Pas encore de compte ? <Link href="/inscription" className="font-semibold text-accent underline">Créer un compte</Link></p>
    </div>
  );
}
