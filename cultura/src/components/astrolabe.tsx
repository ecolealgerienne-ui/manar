import { Glyph } from "./category-art";

const ORBIT = ["astronomie", "histoire", "nature", "art-culture", "sciences", "geographie"];

/** Illustration décorative : les disciplines en orbite autour de la curiosité. */
export function Astrolabe() {
  return (
    <div aria-hidden className="relative mx-auto aspect-square w-full max-w-[30rem]">
      <svg viewBox="0 0 400 400" className="spin-slow absolute inset-0 size-full text-gold/50" fill="none" stroke="currentColor">
        <circle cx="200" cy="200" r="196" strokeDasharray="1 9" strokeWidth="6" />
        <circle cx="200" cy="200" r="160" />
        <ellipse cx="200" cy="200" rx="160" ry="62" />
        <ellipse cx="200" cy="200" rx="160" ry="62" transform="rotate(60 200 200)" />
        <ellipse cx="200" cy="200" rx="160" ry="62" transform="rotate(120 200 200)" />
      </svg>
      <div className="spin-reverse absolute inset-[10%]">
        {ORBIT.map((slug, i) => {
          const angle = (i / ORBIT.length) * 2 * Math.PI;
          return (
            <span key={slug} className="absolute -ml-7 -mt-7 size-14" style={{ left: `${(50 + 50 * Math.cos(angle)).toFixed(2)}%`, top: `${(50 + 50 * Math.sin(angle)).toFixed(2)}%` }}>
              <span className="spin-slow-keep grid size-full place-items-center rounded-full border border-cream/20 text-cream shadow-lg" style={{ background: `var(--orb-${i})` }}>
                <Glyph slug={slug} className="size-8" />
              </span>
            </span>
          );
        })}
      </div>
      <div className="absolute inset-0 grid place-items-center">
        <span className="grid size-32 place-items-center rounded-full bg-cream font-serif text-7xl italic text-night shadow-[0_0_80px_-5px_var(--color-gold)]">?</span>
      </div>
    </div>
  );
}
