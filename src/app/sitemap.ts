import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { isMysteryBoxInNav } from "@/features/products/repositories/product-repository";
import { publicHomeUrl, resolvePublicOrigin } from "@/shared/config/public-origin";

const BASE_URL = resolvePublicOrigin();

// Regenera el sitemap cada hora para reflejar altas y bajas de productos sin redeploy.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, leagues, teams, mysteryBoxAvailable] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true, productKind: "JERSEY" },
      select: { slug: true, updatedAt: true },
    }),
    prisma.league.findMany({
      select: { slug: true },
      where: {
        teams: { some: { products: { some: { isActive: true } } } },
      },
    }),
    prisma.team.findMany({
      select: { slug: true },
      where: { products: { some: { isActive: true } } },
    }),
    isMysteryBoxInNav(),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: publicHomeUrl() },
    { url: `${BASE_URL}/productos` },
    { url: `${BASE_URL}/ligas` },
    ...(mysteryBoxAvailable
      ? [{ url: `${BASE_URL}/caja-misteriosa` }]
      : []),
    { url: `${BASE_URL}/sobre-nosotros` },
    { url: `${BASE_URL}/contacto` },
    { url: `${BASE_URL}/envios` },
    { url: `${BASE_URL}/cambios-devoluciones` },
    { url: `${BASE_URL}/privacidad` },
    { url: `${BASE_URL}/tratamiento-datos` },
    { url: `${BASE_URL}/terminos` },
    { url: `${BASE_URL}/cookies` },
  ];

  return [
    ...staticRoutes,
    ...products.map((p) => ({
      url: `${BASE_URL}/productos/${p.slug}`,
      lastModified: p.updatedAt,
    })),
    ...leagues.map((l) => ({
      url: `${BASE_URL}/ligas/${l.slug}`,
    })),
    ...teams.map((t) => ({
      url: `${BASE_URL}/equipos/${t.slug}`,
    })),
  ];
}
