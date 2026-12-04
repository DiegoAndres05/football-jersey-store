import type { CSSProperties } from "react";
import { HERO_SNOWFLAKES } from "@/components/home/hero-christmas-motion";

function SnowCrystal() {
  return (
    <svg viewBox="0 0 24 24" className="block h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
      <path d="M12 2v20M3.34 7l17.32 10M3.34 17 20.66 7" />
      <path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5" />
    </svg>
  );
}

/**
 * Nieve en CSS puro: sin JS en el cliente. La caída usa unidades `cqh`
 * del contenedor `.hero-snow`, así recorre toda la altura de la tarjeta.
 */
export function HeroSnowfall() {
  return (
    <div className="hero-snow">
      {HERO_SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          data-hero-decoration={`snow-${flake.id}`}
          className="hero-snowflake"
          style={
            {
              left: `${flake.leftPct}%`,
              width: flake.sizePx,
              height: flake.sizePx,
              opacity: flake.opacity,
              "--flake-fall": `${flake.fallMs}ms`,
              "--flake-delay": `${flake.delayMs}ms`,
              "--flake-drift": `${flake.driftPx}px`,
              "--flake-rest": `${flake.restPct}%`,
            } as CSSProperties
          }
        >
          {flake.shape === "crystal" ? <SnowCrystal /> : <span className="block h-full w-full rounded-full bg-current" />}
        </span>
      ))}
    </div>
  );
}
