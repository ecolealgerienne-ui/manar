import type { CSSProperties } from "react";

// Couleur et motif dessinés pour chaque grande catégorie (tracés originaux, grille 48×48).
const THEMES: Record<string, { color: string; paths: string[] }> = {
  histoire: { color: "#8a3b1f", paths: ["M8 40h32M11 36h26M14 18v18M22 18v18M30 18v18M36 18v18M9 16 24 7l15 9z"] },
  geographie: { color: "#14614f", paths: ["M24 7a17 17 0 1 0 0 34 17 17 0 0 0 0-34zM7 24h34M24 7c-10 9-10 25 0 34M24 7c10 9 10 25 0 34"] },
  sciences: { color: "#2b3f8f", paths: ["M19 8h10M21 8v11L11 37a3 3 0 0 0 3 4h20a3 3 0 0 0 3-4L27 19V8M15 31h18"] },
  "corps-medecine": { color: "#9b2d4a", paths: ["M24 40C10 31 6 23 9 16c3-7 12-7 15 0 3-7 12-7 15 0 3 7-1 15-15 24z", "M6 25h11l4-7 6 14 4-7h11"] },
  astronomie: { color: "#1d2155", paths: ["M24 15a9 9 0 1 0 0 18 9 9 0 0 0 0-18z", "M11 31c-7 4-6 7 2 5 8-1 20-8 26-15 5-6 3-9-4-6", "M39 36v4M37 38h4M9 10v4M7 12h4"] },
  "philosophie-psychologie": { color: "#5b3a7e", paths: ["M24 24c0-3 4-3 4 0 0 5-8 5-8 0 0-8 12-8 12 0 0 11-16 11-16 0 0-14 20-14 20 0 0 17-24 17-24 0"] },
  "droit-societe": { color: "#35505c", paths: ["M24 8v32M14 40h20M9 14h30M14 14l-7 14h14zM34 14l-7 14h14z"] },
  religions: { color: "#76591a", paths: ["M24 6v6M24 36v6M6 24h6M36 24h6M11 11l5 5M32 32l5 5M11 37l5-5M32 16l5-5", "M24 17a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"] },
  "art-culture": { color: "#a3432f", paths: ["M24 7C13 7 7 15 7 24s7 17 17 17c5 0 3-6 6-8s11 1 11-9S35 7 24 7z", "M16 19h.1M25 15h.1M33 20h.1M15 29h.1"] },
  litterature: { color: "#6b2340", paths: ["M24 13c-4-4-11-5-17-3v27c6-2 13-1 17 3 4-4 11-5 17-3V10c-6-2-13-1-17 3zM24 13v27"] },
  nature: { color: "#3f6420", paths: ["M10 38C8 20 20 8 40 8c0 20-11 33-30 30zM10 40c6-12 14-19 23-24"] },
  economie: { color: "#0f5a6b", paths: ["M8 40h32M13 40V28M22 40V21M31 40V26M9 20l11-9 8 5 11-9M39 7v8M39 7h-8"] },
  "mode-luxe": { color: "#4a2338", paths: ["M24 17c0-4 6-3 6-7a6 6 0 0 0-12 0M24 17 6 32c-2 2-1 5 2 5h32c3 0 4-3 2-5z"] },
  architecture: { color: "#6d4b36", paths: ["M7 41h34M11 41V23a13 13 0 0 1 26 0v18M18 41V25a6 6 0 0 1 12 0v16M24 10V6"] },
  insolite: { color: "#8c2f6b", paths: ["M24 6l4 13 13 5-13 5-4 13-4-13-13-5 13-5z", "M39 8v6M36 11h6"] },
};
const DEFAULT = { color: "#3a3357", paths: THEMES.insolite.paths };

export const themeOf = (slug?: string | null) => (slug && THEMES[slug]) || DEFAULT;
export const catStyle = (slug?: string | null) => ({ "--cat": themeOf(slug).color }) as CSSProperties;

export function Glyph({ slug, className }: { slug?: string | null; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {themeOf(slug).paths.map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)}
    </svg>
  );
}
