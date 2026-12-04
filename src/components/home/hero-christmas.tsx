import { HERO_CHRISTMAS_MOTION } from "@/components/home/hero-christmas-motion";
import { HeroSnowfall } from "@/components/home/hero-snowfall";

/** Esfera navideña colgando de un hilo dorado, con una ramita de acebo arriba. */
function HangingOrnament() {
  return (
    <svg viewBox="0 0 36 84" className="h-[84px] w-9" fill="none">
      {/* Hilo */}
      <path d="M18 0v46" stroke="#b8975a" strokeWidth="1" />
      {/* Acebo: dos hojas verde pino y tres bayas */}
      <path d="M17 9c-4-5-10-5-13-2 3 0 5 2 5 4 2-1 5-1 8-2Z" fill="#2f5d46" />
      <path d="M19 9c4-5 10-5 13-2-3 0-5 2-5 4-2-1-5-1-8-2Z" fill="#3b6b52" />
      <circle cx="16" cy="11" r="1.9" fill="#9e2b25" />
      <circle cx="20" cy="11" r="1.9" fill="#9e2b25" />
      <circle cx="18" cy="13.6" r="1.9" fill="#8a2420" />
      {/* Anilla y casquillo */}
      <circle cx="18" cy="47.5" r="2" stroke="#b8975a" strokeWidth="1" />
      <rect x="14.5" y="49" width="7" height="4" rx="1" fill="#c9a96a" />
      {/* Esfera */}
      <circle cx="18" cy="67" r="14" fill="#9e2b25" />
      <path d="M4.6 63.5c8 2.6 18.8 2.6 26.8 0" stroke="#c9a96a" strokeWidth="1" opacity="0.75" />
      <path d="M4.6 70.5c8 2.6 18.8 2.6 26.8 0" stroke="#c9a96a" strokeWidth="1" opacity="0.75" />
      <ellipse cx="12.5" cy="61" rx="3" ry="4.5" fill="#fff" opacity="0.28" transform="rotate(-28 12.5 61)" />
    </svg>
  );
}

export function HeroChristmas() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      style={{ opacity: HERO_CHRISTMAS_MOTION.opacity }}
    >
      <HeroSnowfall />
      <span data-hero-decoration="ornament" className="hero-ornament pointer-events-none">
        <HangingOrnament />
      </span>
    </div>
  );
}
