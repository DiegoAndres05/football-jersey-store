# SEO-ACTION-PLAN — Flashsport (football-jersey-store)

Fecha: 2026-12-04 · Basado en `SEO-AUDIT.md` · **Ningún cambio de código se aplicó. Todo lo de abajo requiere tu autorización.**

Prioridad = impacto potencial × certeza, ajustado por esfuerzo y riesgo. Los esfuerzos son aproximados y asumen que conoces el proyecto.

## Fase 0 · Verificar (hoy, 30–60 min, sin tocar código)

| # | Acción | Cierra | Resultado esperado |
|---|---|---|---|
| 0.1 | Ejecutar los `curl` de la sección 6 de `SEO-AUDIT.md` (hosts, 404, título, sitemap) | SEO-002, 003, 004 | Confirmar o descartar tres hallazgos |
| 0.2 | PageSpeed Insights móvil: home, `/productos`, una ficha, una liga | SEO-007 | Tabla LCP/INP/CLS/TTFB con fecha y origen |
| 0.3 | Search Console: cobertura de páginas, 404 y Core Web Vitals | SEO-001, 003, 007 | Línea base antes de cambiar nada |
| 0.4 | Confirmar el valor de `NEXT_PUBLIC_SITE_URL` en las 3 variables de Vercel | SEO-002 | Un único host |

## Fase 1 · Mejoras rápidas (semana 1)

| ID | Acción | Esfuerzo | Riesgo | Aceptación |
|---|---|---|---|---|
| SEO-001 | `revalidate` en `sitemap.ts` + `revalidateTag` al cambiar productos desde el admin | S | Bajo | Producto nuevo visible en el sitemap en < 1 h; desactivado desaparece |
| SEO-002 | **Resuelto:** el dominio raíz ya redirige con 308 a `www` (verificado). Opcional: igualar `NEXT_PUBLIC_SITE_URL` en los 3 entornos de Vercel | — | — | Hecho |
| SEO-004 | Quitar `\| Flashsport` de los `title` de ligas, equipos y catálogo | S | Muy bajo | Ningún `<title>` repite la marca |
| SEO-003 | **Verificado:** devuelve 200 con `noindex` (Google la excluye). Sin acción; opcional a largo plazo | — | — | Hecho |
| SEO-013 | `noindex` en `/newsletter/baja`; `disallow` de `/api/` y `/favoritos`; retirar `/design-system` de producción | S | Bajo | Rutas verificadas |

## Fase 2 · Corto plazo (30 días)

| ID | Acción | Esfuerzo | Riesgo | Aceptación |
|---|---|---|---|---|
| SEO-005 | `Product` con `AggregateOffer`/`ProductGroup`, `shippingDetails`, `hasMerchantReturnPolicy`, varias imágenes | M | Medio (el marcado debe coincidir con lo visible) | Rich Results Test sin errores; datos iguales a la ficha |
| SEO-008 | Bloque de contenido útil y único por liga y equipo (tallas, versiones, envíos) | M | Bajo | ≥ 120 palabras únicas por plantilla |
| SEO-015 | Quitar `priority` del sitemap; `lastModified` en ligas y equipos | S | Muy bajo | Sitemap válido |
| SEO-012 | Canonical y OG en `/caja-misteriosa`; `permanentRedirect` si el cambio es definitivo (SEO-011) | S | Bajo | Metadatos presentes |
| SEO-010 | Tratar `liga` con coma como `noindex` en `decideCatalogIndexation`, con pruebas nuevas. **No** ignorar `page=1` sin decidir antes el comportamiento del filtro (ver auditoría) | S | Medio (UX del filtro) | Pruebas `seo-catalog-indexation` en verde |
| — | Si no existe: alta y vinculación de Google Merchant Center con feed coherente con las fichas | M | Bajo | Feed sin errores, precios y disponibilidad iguales al sitio |

## Fase 3 · Mediano plazo (1–3 meses)

| ID | Acción | Esfuerzo | Condición |
|---|---|---|---|
| SEO-006 | Reducir el renderizado dinámico por cookie de moneda (precio por defecto en servidor, moneda en cliente, o caché de Next 16) | M–L | Solo si Fase 0.2 muestra TTFB/LCP de campo fuera de umbral |
| SEO-007 | Confirmar el backfill de variantes y valorar reactivar la optimización de imágenes cuando haya cuota | M | Tras medir |
| SEO-014 | `logo`/`sameAs` en `Organization`; unificar URLs; decidir sobre `SearchAction` | S | Con perfiles sociales reales |
| — | Configurar GA4 o Vercel Analytics para medir ingresos y conversión orgánica | S–M | Antes de medir impacto SEO |
| — | Investigación de palabras clave por intención (equipo + temporada, retro, personalizada) con datos reales de Search Console | M | Requiere acceso a Search Console |

## Fase 4 · Largo plazo (3–12 meses)

- Estrategia de contenidos de apoyo: guía de tallas, cómo distinguir versión Fan y Player, cuidado de camisetas, calendarios por liga. Solo con valor real; sin contenido escalado de baja calidad.
- Reseñas reales de clientes mostradas en la ficha y marcadas con `Review`/`AggregateRating` **solo si son reales y visibles**.
- Revisión trimestral de la política de indexación al añadir catálogo, filtros o idiomas.

## Orden recomendado y dependencias

1. Fase 0 antes de todo: dos hallazgos P1 están sin verificar.
2. SEO-002 antes de SEO-001: conviene fijar el host antes de regenerar el sitemap.
3. SEO-005 y SEO-008 después de la Fase 1, para aislar el efecto de cada cambio.
4. SEO-006 solo con datos de campo.

## Qué necesito de ti para seguir

- **Resultados** de los `curl` y de PageSpeed (o acceso a Search Console con exportaciones de cobertura y consultas).
- **Autorización** por fases: dime «aplica la Fase 1» o los IDs concretos. Antes de editar te muestro el diff; no despliego a producción.
- **Confirmación** de si ya existe una cuenta de Merchant Center o GA4.

## Riesgos y salvedades

- Los cambios de marcado estructurado deben coincidir siempre con el contenido visible; de lo contrario Google puede ignorarlos.
- Ningún cambio garantiza posiciones; Search Console mostrará el efecto con semanas de retraso.
- La nota de la auditoría es interna y no es una métrica de Google.
