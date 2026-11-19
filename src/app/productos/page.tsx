import { Suspense } from "react";
import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getProducts,
  getLeagues,
  getSeasons,
  getVersions,
  getSizes,
  getTeamsByLeague,
  getCatalogPriceBounds,
} from "@/features/products/repositories/product-repository";
import { ProductGrid } from "@/features/products/components/product-grid";
import { CatalogSortControl, ProductFilters } from "@/features/products/components/product-filters";
import { MobileFilterSheet } from "@/features/products/components/mobile-filter-sheet";
import { EmptyState } from "@/features/products/components/empty-state";
import { parseProductFiltersParams, productFiltersFromParams } from "@/features/products/schemas/product-filters-schema";
import type { ProductFilters as FilterParams } from "@/features/products/types/product-types";
import { RecentlyViewed } from "@/features/products/components/recently-viewed";
import { formatPriceWithCurrency, getCurrencyContext } from "@/shared/money/server-helpers";
import { resolvePublicOrigin } from "@/shared/config/public-origin";
import { INDEXABLE, NOINDEX_FOLLOW } from "@/features/seo/domain/robots-policy";
import { buildBreadcrumbJsonLd } from "@/features/seo/domain/breadcrumb-json-ld";
import { serializeJsonLd } from "@/features/seo/domain/serialize-json-ld";
import { decideCatalogIndexation } from "@/features/seo/domain/catalog-indexation";
import { appendKeywords } from "@/features/seo/domain/keywords";
import { CATALOG_CARD_IMAGE_SIZES } from "@/features/products/domain/card-image-sizes";

const siteUrl = resolvePublicOrigin();

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const decision = decideCatalogIndexation(params as Record<string, string | undefined>);

  const robots = decision.action === "noindex" ? NOINDEX_FOLLOW : INDEXABLE;

  return {
    title: "Camisetas de fútbol en Colombia | Equipos y ligas",
    description:
      "Compra camisetas de fútbol en Colombia de tus equipos y ligas favoritas. Elige temporada, talla y versión, con personalización y envíos nacionales.",
    keywords: appendKeywords(
      "catálogo de camisetas de fútbol",
      "camisetas de fútbol por liga",
      "camisetas de fútbol por equipo",
      "camisetas de fútbol por temporada",
    ),
    robots,
    alternates: { canonical: `${siteUrl}/productos` },
    openGraph: {
      title: "Camisetas de fútbol en Colombia | Flashsport",
      description:
        "Compra camisetas de fútbol en Colombia de tus equipos y ligas favoritas. Elige temporada, talla y versión, con personalización y envíos nacionales.",
      url: `${siteUrl}/productos`,
      siteName: "Flashsport",
      type: "website",
      locale: "es_CO",
      images: [{ url: "/flashsport-logo.png", alt: "Flashsport — camisetas de fútbol" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Camisetas de fútbol en Colombia | Flashsport",
      description:
        "Compra camisetas de fútbol en Colombia de tus equipos y ligas favoritas. Elige temporada, talla y versión, con personalización y envíos nacionales.",
      images: ["/flashsport-logo.png"],
    },
  };
}

export default async function ProductosPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const decision = decideCatalogIndexation(params as Record<string, string | undefined>);
  if (decision.action === "redirect") {
    permanentRedirect(decision.destination);
  }

  const raw = parseProductFiltersParams(params);
  const filters = productFiltersFromParams(raw);

  const [result, leagues, allTeams, seasons, versions, sizes, currencyCtx, priceBounds] = await Promise.all([
    getProducts(filters),
    getLeagues(),
    getTeamsByLeague(),
    getSeasons(),
    getVersions(),
    getSizes(),
    getCurrencyContext(),
    getCatalogPriceBounds(),
  ]);
  const leagueSlugs = new Set((filters.league ?? "").split(",").filter(Boolean));
  const teams = leagueSlugs.size === 0
    ? []
    : allTeams.filter((team) => team.league != null && leagueSlugs.has(team.league.slug));

  const activeFilters = buildActiveFilters(raw, {
    league: new Map(leagues.map((l) => [l.slug, l.name])),
    team: new Map(allTeams.map((t) => [t.slug, t.name])),
    season: new Map(seasons.map((s) => [s.slug, s.name])),
    version: new Map(versions.map((v) => [v.slug, v.name])),
  }, currencyCtx);
  const hasActiveFilters = activeFilters.length > 0;

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Inicio", path: "/" },
    { name: "Catálogo", path: "/productos" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd) }}
      />
    <div className="container-page py-8 md:py-12">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link href="/" className="hover:text-foreground transition-colors">Inicio</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-foreground font-medium">Catálogo</span>
      </div>

      <div className="flex gap-8">
        {/* Sidebar filters (desktop) */}
        <aside className="hidden w-64 shrink-0 self-start lg:sticky lg:top-24 lg:block lg:h-[calc(100vh-6rem)]">
          <div className="h-full space-y-6 overflow-y-auto overscroll-contain pr-2 pb-6">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight">Filtros</h2>
            <ProductFilters
              leagues={leagues.map((l) => ({ slug: l.slug, name: l.name, country: l.country }))}
              teams={teams.map((t) => ({ slug: t.slug, name: t.name }))}
              seasons={seasons}
              versions={versions}
              sizes={sizes}
            />
          </div>
        </aside>

        {/* Main content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-end justify-between gap-4 mb-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">
                Catálogo
              </p>
              <h1 className="mt-1 font-display text-4xl md:text-5xl font-bold uppercase tracking-tight">
                Camisetas
              </h1>
            </div>
            <p className="text-sm text-muted-foreground pb-1 shrink-0">
              {result.total} producto{result.total !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="my-5 grid grid-cols-2 gap-3 lg:hidden">
            <MobileFilterSheet
              leagues={leagues.map((league) => ({ slug: league.slug, name: league.name }))}
              teams={allTeams.map((team) => ({
                slug: team.slug,
                name: team.name,
                leagueSlug: team.league?.slug ?? null,
              }))}
              seasons={seasons.map((season) => ({
                slug: season.slug,
                name: season.name,
                isRetro: season.isRetro,
              }))}
              versions={versions.map((version) => ({ slug: version.slug, name: version.name }))}
              sizes={sizes.map((size) => ({ code: size.code }))}
              priceBounds={priceBounds}
              total={result.total}
              currency={{ currency: currencyCtx.currency, copPerUsd: currencyCtx.copPerUsd }}
            />
            <CatalogSortControl />
          </div>

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 mb-6" aria-label="Filtros activos">
              {activeFilters.map((f) => (
                <a
                  key={f.param}
                  href={f.removeHref}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium lg:min-h-0 hover:border-foreground/40 hover:bg-accent transition-colors"
                >
                  {f.label}
                  <X className="h-3 w-3 text-muted-foreground" />
                </a>
              ))}
              <Link
                href="/productos"
                className="inline-flex min-h-11 items-center text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors lg:min-h-0"
              >
                Limpiar todo
              </Link>
            </div>
          )}

          <Suspense fallback={<CatalogSkeleton />}>
            {result.products.length === 0 ? (
              <EmptyState variant={hasActiveFilters ? "results" : "catalog"} />
            ) : (
              <ProductGrid
                products={result.products}
                priority
                imageSizes={CATALOG_CARD_IMAGE_SIZES}
                currencyContext={currencyCtx}
                contextQuery={new URLSearchParams(
                  Object.entries(params).flatMap(([key, value]) =>
                    Array.isArray(value) ? value.map((item) => [key, item]) : value ? [[key, value]] : [],
                  ),
                ).toString()}
              />
            )}
          </Suspense>

          {/* Pagination */}
          {result.totalPages > 1 && (
            <nav aria-label="Paginación" className="flex flex-wrap items-center justify-center gap-2 mt-10">
              {result.page > 1 ? (
                <Link
                  href={`/productos?page=${result.page - 1}${paramsToQuery(filters)}`}
                  aria-label="Página anterior"
                  className="flex h-10 items-center gap-1 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  ← Anterior
                </Link>
              ) : (
                <span className="flex h-10 cursor-not-allowed items-center gap-1 rounded-md border border-border px-3 text-sm font-medium text-muted-foreground/50 opacity-50">
                  ← Anterior
                </span>
              )}

              {getPaginationItems(result.page, result.totalPages).map((item, i) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${i}`}
                    aria-hidden
                    className="flex h-10 items-center px-1 text-sm text-muted-foreground"
                  >
                    …
                  </span>
                ) : (
                  <Link
                    key={item}
                    href={`/productos?page=${item}${paramsToQuery(filters)}`}
                    aria-current={item === result.page ? "page" : undefined}
                    className={`flex h-10 w-10 items-center justify-center rounded-md text-sm font-medium transition-colors ${
                      item === result.page
                        ? "bg-foreground text-background"
                        : "bg-card border border-border hover:bg-accent text-foreground"
                    }`}
                  >
                    {item}
                  </Link>
                ),
              )}

              {result.page < result.totalPages ? (
                <Link
                  href={`/productos?page=${result.page + 1}${paramsToQuery(filters)}`}
                  aria-label="Página siguiente"
                  className="flex h-10 items-center gap-1 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  Siguiente →
                </Link>
              ) : (
                <span className="flex h-10 cursor-not-allowed items-center gap-1 rounded-md border border-border px-3 text-sm font-medium text-muted-foreground/50 opacity-50">
                  Siguiente →
                </span>
              )}
            </nav>
          )}
          <div id="vistos-recientemente"><RecentlyViewed /></div>
        </div>
      </div>
    </div>
    </>
  );
}

const SORT_LABELS: Record<string, string> = {
  newest: "Novedades",
  "price-asc": "Menor precio",
  "price-desc": "Mayor precio",
  "name-asc": "A-Z",
  "name-desc": "Z-A",
};

type FilterLookups = {
  league: Map<string, string>;
  team: Map<string, string>;
  season: Map<string, string>;
  version: Map<string, string>;
};

function buildActiveFilters(
  raw: ReturnType<typeof parseProductFiltersParams>,
  lookups: FilterLookups,
  currencyCtx: Awaited<ReturnType<typeof getCurrencyContext>>,
): {
  param: string;
  label: string;
  removeHref: string;
}[] {
  const labels: {
    key: keyof typeof raw;
    param: string;
    label: string;
    format: (value: string) => string;
  }[] = [
    { key: "liga", param: "liga", label: "Liga", format: (v) => lookups.league.get(v) ?? v },
    { key: "equipo", param: "equipo", label: "Equipo", format: (v) => lookups.team.get(v) ?? v },
    { key: "temporada", param: "temporada", label: "Temporada", format: (v) => lookups.season.get(v) ?? v },
    { key: "version", param: "version", label: "Versión", format: (v) => lookups.version.get(v) ?? v },
    { key: "talla", param: "talla", label: "Talla", format: (v) => v },
    {
      key: "disponibilidad",
      param: "disponibilidad",
      label: "Disponibilidad",
      format: (v) => (v === "AVAILABLE" ? "Disponible" : "Agotado"),
    },
    {
      key: "modalidad",
      param: "modalidad",
      label: "Modalidad",
      format: (v) => (v === "INMEDIATA" ? "Entrega inmediata" : "Bajo pedido"),
    },
    { key: "q", param: "q", label: "Búsqueda", format: (v) => v },
    { key: "sort", param: "sort", label: "Orden", format: (v) => SORT_LABELS[v] ?? v },
  ];

  const chips = labels.flatMap(({ key, param, label, format }) => {
    const value = raw[key];
    if (typeof value !== "string" || !value || (key === "sort" && value === "default")) return [];
    return [{ param, label: `${label}: ${format(value)}`, removeHref: catalogHrefWithout(raw, [param]) }];
  });

  if (raw.precioMin != null || raw.precioMax != null) {
    const low = raw.precioMin != null ? formatPriceWithCurrency(raw.precioMin, currencyCtx) : null;
    const high = raw.precioMax != null ? formatPriceWithCurrency(raw.precioMax, currencyCtx) : null;
    const label = low && high
      ? `Precio: ${low} – ${high}`
      : low
        ? `Precio: desde ${low}`
        : `Precio: hasta ${high}`;
    chips.push({
      param: "precio",
      label,
      removeHref: catalogHrefWithout(raw, ["precioMin", "precioMax"]),
    });
  }

  return chips;
}

function catalogHrefWithout(
  raw: ReturnType<typeof parseProductFiltersParams>,
  skip: string[],
): string {
  const skipped = new Set(skip);
  const url = new URLSearchParams();
  const pairs: [string, string | number | undefined][] = [
    ["q", raw.q],
    ["liga", raw.liga],
    ["equipo", raw.equipo],
    ["temporada", raw.temporada],
    ["version", raw.version],
    ["talla", raw.talla],
    ["disponibilidad", raw.disponibilidad],
    ["modalidad", raw.modalidad],
    ["sort", raw.sort && raw.sort !== "default" ? raw.sort : undefined],
    ["precioMin", raw.precioMin],
    ["precioMax", raw.precioMax],
  ];
  for (const [key, value] of pairs) {
    if (skipped.has(key) || value == null || value === "") continue;
    url.set(key, String(value));
  }
  const query = url.toString();
  return query ? `/productos?${query}` : "/productos";
}

function CatalogSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border overflow-hidden">
          <Skeleton variant="rectangular" className="aspect-[3/4]" />
          <div className="p-3.5 space-y-2">
            <Skeleton variant="text" className="h-3 w-3/4" />
            <Skeleton variant="text" className="h-4 w-full" />
            <Skeleton variant="text" className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function getPaginationItems(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const items: (number | "ellipsis")[] = [1];
  if (current > 3) items.push("ellipsis");
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    items.push(p);
  }
  if (current < total - 2) items.push("ellipsis");
  items.push(total);
  return items;
}

function paramsToQuery(filters: FilterParams): string {
  const p = new URLSearchParams();
  if (filters.league) p.set("liga", filters.league);
  if (filters.team) p.set("equipo", filters.team);
  if (filters.season) p.set("temporada", filters.season);
  if (filters.version) p.set("version", filters.version);
  if (filters.size) p.set("talla", filters.size);
  if (filters.availability) p.set("disponibilidad", filters.availability);
  if (filters.deliveryMode) p.set("modalidad", filters.deliveryMode);
  if (filters.minPrice != null) p.set("precioMin", String(filters.minPrice));
  if (filters.maxPrice != null) p.set("precioMax", String(filters.maxPrice));
  if (filters.search) p.set("q", filters.search);
  if (filters.sort && filters.sort !== "default") p.set("sort", filters.sort);
  return p.toString() ? `&${p.toString()}` : "";
}