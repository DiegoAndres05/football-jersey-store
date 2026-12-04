# SEO-IMPLEMENTATION-REPORT — Flashsport (football-jersey-store)

Fecha: 2026-12-04 · Alcance: Fase 1 (parte de código) y mejoras rápidas de la Fase 2 · **Sin commit y sin despliegue.**

## Cambios aplicados (6 archivos de código)

| Hallazgo | Archivo | Cambio |
|---|---|---|
| SEO-001 | `src/app/sitemap.ts` | `export const revalidate = 3600`: el sitemap se regenera cada hora |
| SEO-015 | `src/app/sitemap.ts` | Eliminado `priority` (Google lo ignora) |
| SEO-004 | `src/app/ligas/[slug]/page.tsx`, `src/app/equipos/[slug]/page.tsx` | `title` sin el sufijo `\| Flashsport`; lo añade el template del layout |
| SEO-013 | `src/app/robots.ts` | `Disallow` adicional: `/api/`, `/favoritos`, `/newsletter/baja` |
| SEO-013 | `src/app/newsletter/baja/page.tsx` | `metadata` con título y `NOINDEX_NOFOLLOW` |
| SEO-012 | `src/app/caja-misteriosa/page.tsx` | `alternates.canonical` y `openGraph` |

## Validación

| Prueba | Resultado | Entorno |
|---|---|---|
| `tsc --noEmit` | Sin errores | Local (VM) |
| ESLint sobre los archivos tocados | Sin avisos | Local (VM) |
| `tests/seo-*.test.ts` (44 pruebas) | 44 pasan, 0 fallan | Local (VM), con `tsx` temporal para Linux |
| Suite completa (`npm test`) | **No ejecutada** (puede requerir base de datos) | — |
| `next build` | **No ejecutado** | — |
| HTML renderizado / `<title>` real | **No verificado** | — |

Limitaciones: no se comprobó en producción que el sitemap se regenere ni que los títulos queden sin marca duplicada. No hay medición antes/después porque no existe línea base de métricas.

## Pendiente

- ~~SEO-002 y SEO-003~~: **verificados el 2026-12-04** con `curl`. El dominio raíz redirige con 308 a `www`; una URL inexistente devuelve 200 con `noindex` (más una etiqueta `index, follow` del layout; Google aplica la más restrictiva). Sin cambios necesarios.
- **SEO-005 (`Product` JSON-LD)**: cambiaría un contrato cubierto por pruebas (`offers` por variante) y necesita decidir el modelo (`AggregateOffer` o `ProductGroup`) y los datos de envío y devoluciones.
- **SEO-010**: no se aplicó; ver la precaución en `SEO-AUDIT.md`.
- **SEO-011** (`permanentRedirect`): decisión de producto; un 308 queda cacheado en los navegadores.
- `/design-system` en producción: decisión del propietario.

## Criterios de aceptación a comprobar tras desplegar

1. `curl -s <host>/sitemap.xml` refleja un producto nuevo en menos de una hora.
2. `curl -s <host>/ligas/<slug>` → `<title>` con la marca una sola vez.
3. `curl -s <host>/robots.txt` incluye los `Disallow` nuevos.
4. `curl -s <host>/newsletter/baja` contiene `noindex`.
