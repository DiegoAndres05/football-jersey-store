/**
 * Backfill controlado de variantes WebP responsivas para ProductImage.
 *
 * Por defecto es DRY-RUN: descarga cada original, genera las variantes EN
 * MEMORIA e informa tamaños/tiempo. No sube nada ni escribe en la BD.
 *
 *   npx tsx --env-file=.env scripts/generate-image-variants.ts            # dry-run (solo faltantes)
 *   npx tsx --env-file=.env scripts/generate-image-variants.ts --apply    # genera y guarda
 *   ... --all        también regenera imágenes que ya tienen variantes
 *   ... --limit 5    procesa como máximo N imágenes
 *   ... --id <id>    solo una imagen
 *
 * Seguridad: nunca modifica ni borra originales. Solo escribe en variants/ y en
 * la columna ProductImage.variants. Es idempotente (rutas con hash del contenido).
 */
import { prisma } from "../src/lib/prisma";
import { buildVariantBuffers } from "../src/features/products/services/image-variant-generator";
import { generateAndSaveVariants } from "../src/features/products/services/image-variant-service";
import { parseImageVariants } from "../src/shared/images/image-variants";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const APPLY = process.argv.includes("--apply");
const ALL = process.argv.includes("--all");
const LIMIT = Number(arg("--limit") ?? Infinity);
const ONLY_ID = arg("--id");
const kb = (n: number) => `${Math.round(n / 1024)} KB`;

async function main() {
  const images = await prisma.productImage.findMany({
    where: { url: { not: "" }, ...(ONLY_ID ? { id: ONLY_ID } : {}) },
    select: { id: true, productId: true, url: true, variants: true },
    orderBy: { createdAt: "asc" },
  });
  const pending = images.filter((img) => ALL || !parseImageVariants(img.variants)).slice(0, LIMIT);

  console.log(`${APPLY ? "APPLY" : "DRY-RUN"} · imágenes en BD: ${images.length} · a procesar: ${pending.length}\n`);

  let originalBytes = 0;
  let variantBytes = 0;
  let ok = 0;
  const failures: string[] = [];
  const started = Date.now();

  for (const img of pending) {
    try {
      const res = await fetch(img.url, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status} al leer el original`);
      const source = Buffer.from(await res.arrayBuffer());
      originalBytes += source.length;

      if (APPLY) {
        const v = await generateAndSaveVariants(img, source);
        console.log(`✔ ${img.id} → ${v.path} [${v.widths.join(", ")}]`);
      } else {
        const built = await buildVariantBuffers(source);
        const size = built.outputs.reduce((a, o) => a + o.buffer.length, 0);
        variantBytes += size;
        const detail = built.outputs.map((o) => `${o.width}w=${kb(o.buffer.length)}`).join(" ");
        console.log(`· ${img.id} original ${kb(source.length)} (${built.width}x${built.height}) → ${detail}`);
      }
      ok++;
    } catch (err) {
      failures.push(`${img.id}: ${err instanceof Error ? err.message : String(err)}`);
      console.error(`✖ ${img.id}: ${err instanceof Error ? err.message : err}`);
    }
  }

  console.log(`\nOK: ${ok} · Fallos: ${failures.length} · ${((Date.now() - started) / 1000).toFixed(1)} s`);
  console.log(`Originales leídos: ${kb(originalBytes)}`);
  if (!APPLY) {
    console.log(`Almacenamiento adicional estimado: ${kb(variantBytes)} (no se subió nada)`);
    console.log("Ejecuta con --apply para generar y guardar las variantes.");
  }
  if (failures.length > 0) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
