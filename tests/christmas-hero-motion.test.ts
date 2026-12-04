import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HERO_CHRISTMAS_MOTION as motion, HERO_SNOWFLAKES } from "../src/components/home/hero-christmas-motion.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("los copos son deterministas y están dentro de los rangos", () => {
  assert.ok(HERO_SNOWFLAKES.length >= 8);
  assert.equal(new Set(HERO_SNOWFLAKES.map((flake) => flake.id)).size, HERO_SNOWFLAKES.length);
  for (const flake of HERO_SNOWFLAKES) {
    assert.ok(flake.leftPct >= 0 && flake.leftPct <= 100);
    assert.ok(flake.fallMs >= motion.snowFallMinMs && flake.fallMs <= motion.snowFallMaxMs);
    assert.ok(flake.delayMs <= 0);
    assert.ok(flake.restPct >= 0 && flake.restPct <= 80);
  }
  assert.equal(motion.cardFloatPx, 4);
  assert.equal(motion.cardHoverScale, 1.035);
  assert.equal(motion.entranceDurationMs, 800);
  assert.equal(motion.entranceStaggerMs, 500);
  assert.equal(motion.entranceRisePx, 12);
});

test("la decoración queda detrás, no recibe el puntero y se apaga al reducir movimiento", () => {
  const decoration = read("src/components/home/hero-christmas.tsx");
  const page = read("src/app/page.tsx");
  const css = read("src/app/globals.css");
  assert.match(decoration, /aria-hidden="true"/);
  assert.match(decoration, /pointer-events-none/);
  assert.match(decoration, /HERO_CHRISTMAS_MOTION\.opacity/);
  assert.match(page, /HeroChristmas/);
  assert.doesNotMatch(page, /Halloween/);
  assert.match(page, /overflow-x-clip/);
  assert.match(page, /relative z-10/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.hero-snowflake[\s\S]*animation:\s*none/);
  assert.match(css, /\.hero-ornament[\s\S]*animation:\s*none/);
  assert.match(css, /\.hero-jersey-float[\s\S]*animation:\s*none/);
  assert.match(css, /\.hero-jersey-card:hover[\s\S]*transform:\s*none/);
  assert.doesNotMatch(css, /hero-bat|hero-spider/);
  assert.match(css, new RegExp(`${motion.ornamentSwingMs}ms`));
  assert.match(css, new RegExp(`${motion.cardFloatMs}ms`));
  assert.match(css, /1\.035/);
});

test("el texto entra en tres tiempos y la tarjeta flota con foto y sin ella", () => {
  const copy = read("src/components/home/hero-copy-animation.tsx");
  const card = read("src/components/home/hero-product.tsx");
  assert.match(copy, /prefers-reduced-motion:\s*no-preference/);
  assert.match(copy, /data-hero-eyebrow], \[data-hero-title/);
  assert.match(copy, /entranceStaggerMs/);
  const floatAt = card.indexOf("hero-jersey-float");
  const scaleAt = card.indexOf("hero-jersey-card");
  const reserveAt = card.indexOf(">FS<");
  assert.ok(floatAt >= 0 && scaleAt > floatAt && reserveAt > scaleAt);
});
