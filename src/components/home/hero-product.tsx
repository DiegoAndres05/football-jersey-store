import { ProductImage } from "@/shared/ui/product-image";
import Link from "next/link";
import type { ProductCardData } from "@/features/products/types/product-types";

/** Medido: 320→249px, 375→259, 414→298, 640–1023→412, 1024→348, ≥1280→460. */
const HERO_IMAGE_SIZES =
  "(max-width: 359px) 15.5rem, (max-width: 639px) calc(100vw - 7rem), (max-width: 1023px) 26rem, (max-width: 1279px) 22rem, 29rem";

/**
 * Fotografía protagonista del hero: una única imagen de camisetas de la
 * base de datos, sin overlays ni tarjetas. Cuando exista la fotografía
 * oficial de la colección (varias camisetas colgadas), basta con
 * reemplazar la imagen del producto destacado o este contenedor.
 */
export function HeroProduct({ product }: { product: ProductCardData | null }) {
  const image = product?.primaryImage;
  const seasonYear = product?.season.name.replace(/^temporada\s*/i, "");

  const card = (
      <div className="hero-jersey-card relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-[#eeeae5] bg-[#f4f2ee]">
      {image && product ? (
        <ProductImage
          src={image.url}
          variants={image.variants}
          alt=""
          fill
          priority
          sizes={HERO_IMAGE_SIZES}
          className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
      ) : image ? (
        <ProductImage
          src={image.url}
          variants={image.variants}
          alt={image.altText ?? "Camisetas Flashsport"}
          fill
          priority
          sizes={HERO_IMAGE_SIZES}
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-secondary">
          <span aria-hidden className="font-display text-8xl font-bold uppercase leading-none text-muted select-none opacity-40">FS</span>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            Fotografía de producto próximamente
          </p>
        </div>
      )}

      {/* Etiqueta discreta de temporada */}
      <span className="absolute left-4 top-4 rounded-full bg-background/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground backdrop-blur-sm">
        Temporada {seasonYear ?? "25/26"}
      </span>
      </div>
  );

  return (
    <div className="hero-jersey-float">
      {product ? (
        <Link
          href={`/productos/${product.slug}`}
          aria-label={`Ver ${product.name}`}
          className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {card}
        </Link>
      ) : (
        card
      )}
    </div>
  );
}
