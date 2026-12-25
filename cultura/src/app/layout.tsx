import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { currentUser } from "@/lib/auth/session";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "CULTURA — La culture générale, clairement", template: "%s · CULTURA" },
  description: "Explorer, comprendre et retenir : des fiches sourcées en 2, 10 ou 30 minutes.",
};

const themeScript = `try{var t=localStorage.getItem("theme")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="fr" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-screen flex-col">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:bg-surface focus:p-3">Aller au contenu</a>
        <header className="border-b border-line bg-paper">
          <div className="wrap flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
            <Link href="/" className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-[0.18em]"><span aria-hidden className="grid size-9 place-items-center rounded-full bg-accent text-lg italic text-accent-ink">C</span>CULTURA</Link>
            <Nav signedIn={Boolean(user)} />
            <ThemeToggle />
          </div>
        </header>
        <main id="contenu" className="flex-1 pb-20">{children}</main>
        <footer className="starfield py-10 text-sm text-cream/75">
          <div className="wrap">Les fiches sont rédigées par une intelligence artificielle à partir des sources citées. Elles peuvent contenir des erreurs : vérifiez les points importants à la source.</div>
        </footer>
      </body>
    </html>
  );
}
