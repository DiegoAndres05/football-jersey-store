import type { ProductCardData } from "@/features/products/types/product-types";
import type { CurrencyContext } from "@/shared/money/server-helpers";
import { ProductCard } from "./product-card";
import { EmptyState } from "./empty-state";

export function ProductGrid({
  products,
  priority = false,
  imageSizes,
  currencyContext,
  contextQuery,
}: {
  products: ProductCardData[];
  priority?: boolean;
  /** `sizes` de la imagen de tarjeta para este layout (por defecto: grid a ancho completo). */
  imageSizes?: string;
  currencyContext?: CurrencyContext;
  contextQuery?: string;
}) {
  if (products.length === 0) {
    return <EmptyState variant="catalog" />;
  }

  return (
    <div className="grid min-w-0 grid-cols-2 gap-4 md:grid-cols-3 md:gap-5">
      {products.map((product, i) => (
        // Solo la primera tarjeta es candidata LCP (fetchpriority=high + preload);
        // el resto de la primera fila carga eager sin competir por prioridad.
        <ProductCard key={product.id} product={product} priority={priority && i === 0} eager={priority && i < 4} imageSizes={imageSizes} currencyContext={currencyContext} contextQuery={contextQuery} />
      ))}
    </div>
  );
}