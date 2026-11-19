import { prisma } from "@/lib/prisma";
import { supabaseServer, PRODUCT_IMAGES_BUCKET } from "@/lib/supabase/server";
import {
  storeVariants,
  variantFilePaths,
  VARIANT_CACHE_SECONDS,
  type VariantStorage,
} from "./image-variant-generator";
import { parseImageVariants, type ImageVariants } from "@/shared/images/image-variants";

/** Adaptador real de Storage para variantes (originales nunca se tocan). */
export const supabaseVariantStorage: VariantStorage = {
  async upload(path, buffer) {
    const { error } = await supabaseServer.storage.from(PRODUCT_IMAGES_BUCKET).upload(path, buffer, {
      contentType: "image/webp",
      cacheControl: VARIANT_CACHE_SECONDS,
      upsert: true, // misma ruta ⇒ mismo contenido (ruta incluye hash): reintentos seguros
    });
    return { error: error ? { message: error.message } : null };
  },
  async remove(paths) {
    const { error } = await supabaseServer.storage.from(PRODUCT_IMAGES_BUCKET).remove(paths);
    return { error };
  },
};

async function fetchSource(url: string): Promise<Buffer> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`No se pudo leer la imagen original (${res.status}).`);
  return Buffer.from(await res.arrayBuffer());
}

/**
 * Genera y guarda variantes para una imagen. Si ya tenía variantes de otra
 * versión, las borra después de guardar las nuevas (sin ventana rota).
 */
export async function generateAndSaveVariants(
  image: { id: string; productId: string; url: string; variants?: unknown },
  source?: Buffer,
  storage: VariantStorage = supabaseVariantStorage,
): Promise<ImageVariants> {
  const buffer = source ?? (await fetchSource(image.url));
  const variants = await storeVariants({ productId: image.productId, imageId: image.id, source: buffer }, storage);
  await prisma.productImage.update({ where: { id: image.id }, data: { variants } });

  const previous = parseImageVariants(image.variants);
  if (previous && previous.path !== variants.path) {
    await storage.remove(variantFilePaths(previous)).catch(() => undefined);
  }
  return variants;
}

/**
 * Versión best-effort para flujos de subida: un fallo al generar variantes
 * NUNCA bloquea la subida; la UI sigue usando el original y el script de
 * backfill (--missing) puede completarlas después.
 */
export async function tryGenerateVariants(
  image: { id: string; productId: string; url: string; variants?: unknown },
  source?: Buffer,
): Promise<ImageVariants | null> {
  try {
    return await generateAndSaveVariants(image, source);
  } catch (err) {
    console.error(`[image-variants] No se generaron variantes para ${image.id}:`, err);
    return null;
  }
}

export async function removeVariantFilesBestEffort(variantsJson: unknown): Promise<void> {
  const paths = variantFilePaths(variantsJson);
  if (paths.length === 0) return;
  try {
    await supabaseVariantStorage.remove(paths);
  } catch {
    /* best-effort: la BD es la fuente de verdad */
  }
}
