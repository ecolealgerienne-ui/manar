"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav({ signedIn }: { signedIn: boolean }) {
  const path = usePathname();
  const links = [
    ["/", "Accueil"],
    ["/explorer", "Explorer avec l'IA"],
    ["/categories", "Catégories"],
    ["/mes-fiches", "Mes fiches"],
    signedIn ? ["/profil", "Profil"] : ["/connexion", "Connexion"],
  ];
  return (
    <nav aria-label="Menu principal" className="order-last -mx-5 flex w-[calc(100%+2.5rem)] gap-1 overflow-x-auto px-5 md:order-none md:mx-0 md:ml-auto md:w-auto md:px-0">
      {links.map(([href, label]) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-full px-3 py-2 text-sm ${active ? "bg-accent-soft font-semibold text-accent" : "text-muted hover:text-ink"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
