import type { Product, ProductImage, ProductVariant, Team, Season, Version, Size, League } from "@prisma/client";
import type { DeliveryMode } from "./delivery-mode";

export type { DeliveryMode } from "./delivery-mode";

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  kitType: string;
  brand: string | null;
  isFeatured: boolean;
  productKind: string;
  team: Pick<Team, "id" | "slug" | "name" | "shortName"> & {
    league: Pick<League, "id" | "slug" | "name"> | null;
  };
  season: Pick<Season, "id" | "slug" | "name" | "isRetro">;
  /** variants: JSON de variantes WebP responsivas (opcional; sin él se usa url). */
  primaryImage: (Pick<ProductImage, "id" | "url" | "altText"> & { variants?: ProductImage["variants"] }) | null;
  minPrice: number;
  maxPrice: number;
  availability: Availability;
  availableSizes: string[];
  versionNames: string[];
  canBackorder: boolean;
  lastValidProductPrice: number | null;
  displayPrice: number | null;
  showPrice: boolean;
  statusLabel: "En stock" | "Bajo pedido" | "Agotado";
  /** Precio tachado de la variante que se muestra como «Desde», si es mayor. */
  compareAtPrice: number | null;
};

export type Availability = "AVAILABLE" | "ON_DEMAND" | "OUT_OF_STOCK";

/** Catalog delivery-mode filter (URL `modalidad`). Independent of disponibilidad. */
export type DeliveryModeFilter = "INMEDIATA" | "BAJO_PEDIDO";

export type ProductFilters = {
  league?: string;
  team?: string;
  season?: string;
  version?: string;
  size?: string;
  /** AVAILABLE = purchasable; OUT_OF_STOCK = sold out total (not backorder-only). */
  availability?: Availability;
  deliveryMode?: DeliveryModeFilter;
  search?: string;
  sort?: SortOption;
  page?: number;
  /** Precio mínimo de alguna variante, en COP. */
  minPrice?: number;
  /** Precio máximo de alguna variante, en COP. */
  maxPrice?: number;
};

export type SortOption = "default" | "price-asc" | "price-desc" | "name-asc" | "name-desc" | "newest";

export type ProductListResult = {
  products: ProductCardData[];
  total: number;
  page: number;
  totalPages: number;
};

export type VariantWithRelations = ProductVariant & {
  version: Version;
  size: Size;
};

export type ProductDetailData = {
  id: string;
  slug: string;
  name: string;
  shortName: string | null;
  description: string | null;
  kitType: string;
  brand: string | null;
  isFeatured: boolean;
  isActive: boolean;
  productKind: string;
  customizationsEnabled: boolean;
  customizationSurcharge: number;
  hasPlayerPrint: boolean;
  team: Pick<Team, "id" | "slug" | "name" | "shortName" | "crestUrl"> & {
    league: Pick<League, "id" | "slug" | "name" | "country"> | null;
  };
  season: Pick<Season, "id" | "slug" | "name" | "isRetro">;
  players: PlayerData[];
  images: (Pick<ProductImage, "id" | "url" | "altText" | "order" | "isPrimary">)[];
  variants: VariantWithStock[];
  availability: Availability;
  lastValidProductPrice: number | null;
  displayPrice: number | null;
  showPrice: boolean;
  statusLabel: "En stock" | "Bajo pedido" | "Agotado";
};

export type PlayerData = {
  id: string;
  name: string;
  number: string;
};

export type VariantWithStock = VariantWithRelations & {
  stock: number | null;
  availability: Availability;
  allowsBackorder: boolean;
};

export type LeagueData = Pick<League, "id" | "slug" | "name" | "country"> & {
  /** Productos activos, incluidos los agotados. */
  productCount: number;
  /** Se pueden comprar: stock en alguna talla o bajo pedido. */
  purchasableCount: number;
  soldOutCount: number;
};

export type TeamData = Pick<Team, "id" | "slug" | "name" | "shortName"> & {
  league: Pick<League, "id" | "slug" | "name"> | null;
};
