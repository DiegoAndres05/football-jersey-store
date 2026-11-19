/**
 * Variantes responsivas de imágenes de producto (sin optimizador de Vercel).
 *
 * Las variantes se generan UNA vez por versión de imagen (al subirla o con el
 * script de backfill) y se guardan en Supabase Storage junto a los originales:
 *
 *   product-images/variants/{productId}/{imageId}-{hash}-w{ancho}.webp
 *
 * `hash` es el SHA-256 (10 hex) del archivo original, así que la URL cambia
 * cuando cambia la foto → se pueden cachear como inmutables.
 *
 * Este módulo es puro y seguro para cliente/servidor: solo construye URLs.
 */

export const VARIANT_WIDTHS = [400, 640, 828, 1200] as const;
export const VARIANT_FORMAT = "webp" as const;
export const VARIANTS_PREFIX = "variants";
const BUCKET = "product-images";

export type ImageVariants = {
  v: 1;
  /** Ruta en el bucket sin sufijo: variants/{productId}/{imageId}-{hash} */
  path: string;
  /** Anchos realmente generados (nunca mayores que el original). */
  widths: number[];
  /** Dimensiones del original (tras rotación EXIF), para width/height y CLS. */
  width: number;
  height: number;
};

export function variantStoragePath(path: string, width: number): string {
  return `${path}-w${width}.${VARIANT_FORMAT}`;
}

/** Valida el JSON guardado en BD; cualquier forma inesperada → null (usa original). */
export function parseImageVariants(value: unknown): ImageVariants | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<ImageVariants>;
  if (v.v !== 1 || typeof v.path !== "string" || !v.path.startsWith(`${VARIANTS_PREFIX}/`)) return null;
  if (!Array.isArray(v.widths) || v.widths.length === 0) return null;
  if (!v.widths.every((w) => Number.isInteger(w) && w > 0)) return null;
  if (!Number.isInteger(v.width) || !Number.isInteger(v.height) || v.width! <= 0 || v.height! <= 0) return null;
  return { v: 1, path: v.path, widths: [...v.widths].sort((a, b) => a - b), width: v.width!, height: v.height! };
}

function publicBase(): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return base ? `${base.replace(/\/+$/, "")}/storage/v1/object/public/${BUCKET}` : null;
}

export type ResponsiveSource = {
  src: string;
  srcSet?: string;
  width?: number;
  height?: number;
};

/**
 * Devuelve src/srcSet para <img>. Sin variantes válidas → la url original
 * (fallback), de modo que una imagen recién subida nunca queda rota.
 * `src` apunta a la variante mediana: navegadores sin srcset no descargan el original.
 */
export function responsiveImageSource(url: string, variantsJson: unknown): ResponsiveSource {
  const variants = parseImageVariants(variantsJson);
  const base = publicBase();
  if (!variants || !base) return { src: url };
  const urlFor = (w: number) => `${base}/${variantStoragePath(variants.path, w)}`;
  const fallbackWidth = variants.widths.find((w) => w >= 640) ?? variants.widths[variants.widths.length - 1];
  return {
    src: urlFor(fallbackWidth),
    srcSet: variants.widths.map((w) => `${urlFor(w)} ${w}w`).join(", "),
    width: variants.width,
    height: variants.height,
  };
}
