import { createHash } from "node:crypto";
import sharp from "sharp";
import {
  VARIANT_WIDTHS,
  VARIANTS_PREFIX,
  parseImageVariants,
  variantStoragePath,
  type ImageVariants,
} from "@/shared/images/image-variants";

/**
 * Genera variantes WebP de una imagen de producto UNA sola vez por versión.
 * Nunca toca el original: escribe archivos nuevos bajo variants/.
 * Las URLs llevan el hash del original, por eso se cachean 1 año.
 */

export const VARIANT_QUALITY = 80;
/** 1 año: seguro porque la ruta cambia cuando cambia el contenido. */
export const VARIANT_CACHE_SECONDS = "31536000";

export type BuiltVariants = {
  hash: string;
  width: number;
  height: number;
  outputs: { width: number; buffer: Buffer }[];
};

export function contentHash(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex").slice(0, 10);
}

/** Anchos a generar: los estándar que no superen el original (nunca amplía). */
export function targetWidths(originalWidth: number): number[] {
  const widths = VARIANT_WIDTHS.filter((w) => w <= originalWidth);
  return widths.length > 0 ? [...widths] : [originalWidth];
}

export async function buildVariantBuffers(source: Buffer): Promise<BuiltVariants> {
  // rotate() aplica la orientación EXIF para que width/height sean los visibles.
  const meta = await sharp(source).rotate().toBuffer({ resolveWithObject: true }).then((r) => r.info);
  const outputs = [];
  for (const width of targetWidths(meta.width)) {
    // Solo redimensiona en proporción: sin recortes (escudos/patrocinadores intactos).
    const buffer = await sharp(source)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: VARIANT_QUALITY })
      .toBuffer();
    outputs.push({ width, buffer });
  }
  return { hash: contentHash(source), width: meta.width, height: meta.height, outputs };
}

export type VariantStorage = {
  upload(path: string, buffer: Buffer): Promise<{ error: { message: string } | null }>;
  remove(paths: string[]): Promise<{ error: unknown }>;
};

export function variantFilePaths(variantsJson: unknown): string[] {
  const variants = parseImageVariants(variantsJson);
  return variants ? variants.widths.map((w) => variantStoragePath(variants.path, w)) : [];
}

/**
 * Sube las variantes y devuelve el JSON a guardar en ProductImage.variants.
 * Idempotente: misma imagen + mismo contenido → mismas rutas (upsert).
 */
export async function storeVariants(
  input: { productId: string; imageId: string; source: Buffer },
  storage: VariantStorage,
): Promise<ImageVariants> {
  const built = await buildVariantBuffers(input.source);
  const path = `${VARIANTS_PREFIX}/${input.productId}/${input.imageId}-${built.hash}`;
  const uploaded: string[] = [];
  for (const out of built.outputs) {
    const filePath = variantStoragePath(path, out.width);
    const { error } = await storage.upload(filePath, out.buffer);
    if (error) {
      // Sin huérfanos parciales: si falla una, se limpian las ya subidas.
      if (uploaded.length > 0) await storage.remove(uploaded);
      throw new Error(`No se pudo subir la variante ${filePath}: ${error.message}`);
    }
    uploaded.push(filePath);
  }
  return { v: 1, path, widths: built.outputs.map((o) => o.width), width: built.width, height: built.height };
}
