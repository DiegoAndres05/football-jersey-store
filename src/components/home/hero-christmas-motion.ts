export const HERO_CHRISTMAS_MOTION = {
  opacity: 0.9,
  snowFallMinMs: 9_000,
  snowFallMaxMs: 16_000,
  ornamentTravelPx: 4,
  ornamentSwingMs: 7_000,
  cardFloatPx: 4,
  cardFloatMs: 4_000,
  cardHoverScale: 1.035,
  hoverMs: 300,
  entranceDurationMs: 800,
  entranceStaggerMs: 500,
  entranceRisePx: 12,
} as const;

export type Snowflake = {
  id: string;
  /** Posición horizontal en % del ancho de la tarjeta. */
  leftPct: number;
  /** Diámetro en px. */
  sizePx: number;
  fallMs: number;
  /** Retardo negativo: la nieve ya está repartida al cargar. */
  delayMs: number;
  /** Desplazamiento lateral total durante la caída. */
  driftPx: number;
  /** Posición fija (en % de alto) cuando se reduce el movimiento. */
  restPct: number;
  /** Cristal de seis brazos o punto simple. */
  shape: "crystal" | "dot";
  opacity: number;
};

/**
 * Valores fijos (no aleatorios) para que el HTML del servidor y el del
 * cliente coincidan y no haya desajustes de hidratación.
 */
export const HERO_SNOWFLAKES: readonly Snowflake[] = [
  { id: "s1", leftPct: 6, sizePx: 10, fallMs: 13_000, delayMs: -2_000, driftPx: 14, restPct: 18, shape: "crystal", opacity: 0.85 },
  { id: "s2", leftPct: 14, sizePx: 4, fallMs: 10_000, delayMs: -7_500, driftPx: -10, restPct: 46, shape: "dot", opacity: 0.7 },
  { id: "s3", leftPct: 22, sizePx: 6, fallMs: 15_000, delayMs: -11_000, driftPx: 18, restPct: 30, shape: "dot", opacity: 0.6 },
  { id: "s4", leftPct: 31, sizePx: 12, fallMs: 16_000, delayMs: -5_000, driftPx: -16, restPct: 58, shape: "crystal", opacity: 0.75 },
  { id: "s5", leftPct: 39, sizePx: 3, fallMs: 9_000, delayMs: -1_000, driftPx: 8, restPct: 12, shape: "dot", opacity: 0.65 },
  { id: "s6", leftPct: 47, sizePx: 5, fallMs: 12_000, delayMs: -9_000, driftPx: -12, restPct: 38, shape: "dot", opacity: 0.7 },
  { id: "s7", leftPct: 55, sizePx: 9, fallMs: 14_000, delayMs: -3_500, driftPx: 12, restPct: 66, shape: "crystal", opacity: 0.8 },
  { id: "s8", leftPct: 63, sizePx: 4, fallMs: 11_000, delayMs: -6_000, driftPx: -8, restPct: 22, shape: "dot", opacity: 0.6 },
  { id: "s9", leftPct: 71, sizePx: 6, fallMs: 13_500, delayMs: -12_000, driftPx: 16, restPct: 50, shape: "dot", opacity: 0.7 },
  { id: "s10", leftPct: 79, sizePx: 11, fallMs: 15_500, delayMs: -8_000, driftPx: -14, restPct: 74, shape: "crystal", opacity: 0.75 },
  { id: "s11", leftPct: 87, sizePx: 3, fallMs: 9_500, delayMs: -4_000, driftPx: 10, restPct: 34, shape: "dot", opacity: 0.65 },
  { id: "s12", leftPct: 94, sizePx: 5, fallMs: 12_500, delayMs: -10_500, driftPx: -10, restPct: 62, shape: "dot", opacity: 0.6 },
];
