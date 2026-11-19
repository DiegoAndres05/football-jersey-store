import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {
  parseImageVariants,
  responsiveImageSource,
  variantStoragePath,
  VARIANT_WIDTHS,
} from "../src/shared/images/image-variants.ts";
import {
  buildVariantBuffers,
  contentHash,
  storeVariants,
  targetWidths,
  variantFilePaths,
  type VariantStorage,
} from "../src/features/products/services/image-variant-generator.ts";

const SUPA = "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_URL = SUPA;

const valid = { v: 1, path: "variants/p1/img1-abc123", widths: [640, 400, 828], width: 1280, height: 1600 };

// ---------------- parseImageVariants ----------------

test("parseImageVariants: null / forma inválida -> null (se usa el original)", () => {
  assert.equal(parseImageVariants(null), null);
  assert.equal(parseImageVariants({}), null);
  assert.equal(parseImageVariants({ ...valid, v: 2 }), null);
  assert.equal(parseImageVariants({ ...valid, widths: [] }), null);
  assert.equal(parseImageVariants({ ...valid, widths: [400, -1] }), null);
  assert.equal(parseImageVariants({ ...valid, path: "products/p1/original.jpg" }), null, "nunca apunta a originales");
  assert.equal(parseImageVariants({ ...valid, width: 0 }), null);
});

test("parseImageVariants: ordena los anchos", () => {
  assert.deepEqual(parseImageVariants(valid)?.widths, [400, 640, 828]);
});

// ---------------- responsiveImageSource ----------------

test("responsiveImageSource: sin variantes -> url original, sin srcset", () => {
  const original = `${SUPA}/storage/v1/object/public/product-images/products/p1/a.jpg`;
  assert.deepEqual(responsiveImageSource(original, null), { src: original });
  assert.deepEqual(responsiveImageSource(original, { bogus: true }), { src: original });
});

test("responsiveImageSource: con variantes -> srcset real de WebP y src mediano", () => {
  const r = responsiveImageSource("https://x/original.jpg", valid);
  const base = `${SUPA}/storage/v1/object/public/product-images/variants/p1/img1-abc123`;
  assert.equal(r.src, `${base}-w640.webp`);
  assert.equal(r.srcSet, `${base}-w400.webp 400w, ${base}-w640.webp 640w, ${base}-w828.webp 828w`);
  assert.equal(r.width, 1280);
  assert.equal(r.height, 1600);
  assert.ok(!r.srcSet!.includes("/_next/image"));
});

test("responsiveImageSource: src usa el mayor ancho si todos son < 640", () => {
  const r = responsiveImageSource("https://x/o.jpg", { ...valid, widths: [400, 500] });
  assert.ok(r.src.endsWith("-w500.webp"));
});

// ---------------- generator ----------------

test("targetWidths: nunca amplía; imagen pequeña conserva su ancho", () => {
  assert.deepEqual(targetWidths(1349), [...VARIANT_WIDTHS]);
  assert.deepEqual(targetWidths(768), [400, 640]);
  assert.deepEqual(targetWidths(300), [300]);
});

async function jpeg(width: number, height: number): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: { r: 200, g: 30, b: 30 } } }).jpeg().toBuffer();
}

test("buildVariantBuffers: WebP, proporción conservada, sin recorte", async () => {
  const built = await buildVariantBuffers(await jpeg(1280, 1600));
  assert.equal(built.width, 1280);
  assert.equal(built.height, 1600);
  assert.deepEqual(built.outputs.map((o) => o.width), [400, 640, 828, 1200]);
  for (const out of built.outputs) {
    const meta = await sharp(out.buffer).metadata();
    assert.equal(meta.format, "webp");
    assert.equal(meta.width, out.width);
    assert.equal(meta.height, Math.round((out.width * 1600) / 1280));
  }
});

test("contentHash: estable y distinto por contenido", async () => {
  const a = await jpeg(10, 10);
  assert.equal(contentHash(a), contentHash(Buffer.from(a)));
  assert.notEqual(contentHash(a), contentHash(await jpeg(11, 10)));
});

function fakeStorage(failOn?: string) {
  const uploaded: string[] = [];
  const removed: string[][] = [];
  const storage: VariantStorage = {
    async upload(path) {
      if (failOn && path.includes(failOn)) return { error: { message: "boom" } };
      uploaded.push(path);
      return { error: null };
    },
    async remove(paths) {
      removed.push(paths);
      return { error: null };
    },
  };
  return { storage, uploaded, removed };
}

test("storeVariants: sube bajo variants/ con hash y devuelve JSON válido", async () => {
  const source = await jpeg(900, 1200);
  const { storage, uploaded } = fakeStorage();
  const v = await storeVariants({ productId: "p1", imageId: "img1", source }, storage);
  assert.equal(v.path, `variants/p1/img1-${contentHash(source)}`);
  assert.deepEqual(v.widths, [400, 640, 828]);
  assert.deepEqual(uploaded, v.widths.map((w) => variantStoragePath(v.path, w)));
  assert.ok(uploaded.every((p) => p.startsWith("variants/") && p.endsWith(".webp")));
  assert.ok(parseImageVariants(v));
  assert.deepEqual(variantFilePaths(v), uploaded);
});

test("storeVariants: si falla una subida, limpia las ya subidas y lanza", async () => {
  const { storage, uploaded, removed } = fakeStorage("-w828");
  await assert.rejects(
    storeVariants({ productId: "p1", imageId: "img1", source: await jpeg(900, 1200) }, storage),
    /variante/,
  );
  assert.deepEqual(removed, [uploaded]);
});
