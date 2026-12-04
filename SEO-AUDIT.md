# SEO-AUDIT — Flashsport (football-jersey-store)

- **Fecha:** 2026-12-04
- **Modo:** FULL, ejecutado hasta la fase de plan. **No se modificó ningún archivo del proyecto**; solo se añadieron `SEO-AUDIT.md` y `SEO-ACTION-PLAN.md`.
- **Método:** lectura del código fuente, del build local (`.next/`) y consulta puntual del sitio de producción con WebFetch.
- **Entorno de las evidencias:** cada evidencia indica si es **[CÓDIGO]**, **[BUILD LOCAL]** o **[PRODUCCIÓN, indicativa]**. WebFetch devuelve un resumen generado por un modelo, no el HTML crudo, así que lo de producción es orientativo y no sustituye una comprobación con `curl`.
- **Estados:** **MEDIDO** (verificado en archivo o artefacto), **ESTIMADO** (inferido, con método), **POR VERIFICAR** (no se pudo comprobar en esta sesión).

---

## 1. Resumen ejecutivo

La base SEO es sólida y está por encima de la media de tiendas hechas a medida. Hay política de indexación por tipo de página, canonical en todas las páginas indexables, JSON-LD serializado de forma segura, migas de pan estructuradas, validación estricta de la URL pública y trabajo reciente de imágenes con `srcset` real.

Los riesgos reales están en tres frentes:

1. **El sitemap se congela en cada despliegue.** Se genera en el build y no se vuelve a calcular. En una tienda donde el catálogo cambia desde el panel admin, esto deja productos nuevos fuera y productos desactivados dentro.
2. **Host canónico y códigos 404: verificados el 2026-12-04 con `curl` y sin problema grave.** El dominio raíz redirige con 308 a `www`. Las páginas inexistentes devuelven 200 pero con `noindex`, así que Google las excluye.
3. **El rendimiento real no está medido.** Todas las cifras de imágenes son de laboratorio local. No hay datos de PageSpeed Insights, CrUX ni Search Console en el repositorio, y todas las páginas públicas se renderizan dinámicamente por la cookie de moneda.

Hay también mejoras rápidas de bajo riesgo: títulos con la marca duplicada, JSON-LD de producto incompleto para fichas de comerciante y páginas de liga y equipo con muy poco texto.

## 2. Diagnóstico general

| Área | Estado |
|---|---|
| Stack | Next.js 16.3.3 (App Router), React 18.3, Prisma 5 + Postgres (Supabase), Vercel, Tailwind. Metadata API nativa |
| Mercado | Colombia, español (`es_CO`), un solo idioma y país, sin hreflang (correcto) |
| Modelo de negocio | E-commerce B2C de camisetas con personalización, catálogo pequeño (~23 productos activos en el sitemap de producción) |
| Páginas estratégicas | `/` , `/productos`, `/ligas/[slug]`, `/equipos/[slug]`, `/productos/[slug]` |
| Medición disponible | Token de verificación de Search Console en `layout.tsx`. No se encontró GA4, Vercel Analytics ni integración con Merchant Center en el repositorio |
| Herramientas usadas | Lectura de código, `.next/`, WebFetch. Lighthouse no está instalado. `curl` a producción bloqueado por el proxy de mi entorno |

## 3. Puntuación SEO por categoría (evaluación interna)

> Es una evaluación interna de esta auditoría. **No es una métrica de Google** y no predice posiciones.

**Metodología.** Cada categoría parte de 100. Se restan 10 puntos por hallazgo P1, 5 por P2 y 2 por P3, y la mitad si el hallazgo está **POR VERIFICAR**. Los hallazgos se asignan a su categoría principal. Rendimiento queda **sin puntuar** porque no hay datos medidos; la nota global usa solo las categorías puntuables, reponderadas.

| Categoría | Peso | Puntos | Hallazgos que restan | Confianza |
|---|---|---|---|---|
| Rastreo e indexación | 35 % | **82** | 001, 003 (P3), 010, 013, 015 (002 resuelto) | Media-alta |
| On-page y contenido | 25 % | **86** | 004, 008, 012, 016 | Media |
| Datos estructurados | 15 % | **93** | 005, 014 | Media |
| Rendimiento / Core Web Vitals | 25 % | **N/D** | 006, 007 (sin datos de campo) | Baja |
| **Global (sobre lo puntuable)** | | **≈ 86 / 100** | Línea base antes de desplegar los cambios de la Fase 1 y 2 | Media |

## 4. Lo que está bien hecho (conservar)

- **Política de indexación por página:** `INDEXABLE`, `NOINDEX_FOLLOW` y `NOINDEX_NOFOLLOW` en `features/seo/domain/robots-policy.ts`. Las páginas privadas (carrito, checkout, cuenta, favoritos, confirmación de pedido) llevan `noindex`.
- **Canonical** presente en home, catálogo, ligas, equipos, producto y páginas legales.
- **Filtros del catálogo** con decisión explícita (`decideCatalogIndexation`) y pruebas automáticas (`tests/seo-*.test.ts`).
- **JSON-LD** con serialización segura frente a `<`, `>` y `&` (`serialize-json-ld.ts`). Hay `Organization`, `WebSite`, `Product`+`Offer`, `BreadcrumbList`.
- **`resolvePublicOrigin()`** falla en producción si falta la URL, no es HTTPS, es localhost o lleva path.
- **Imágenes:** variantes WebP con `srcset`/`sizes`, una sola imagen LCP con `fetchpriority="high"`, fuentes locales con `next/font` y `display: swap` (según `IMAGE-PERFORMANCE-REPORT.md` y `shared/ui/product-image.tsx`).
- **Sitemap** con productos activos de tipo JERSEY, ligas y equipos con stock. `<html lang="es">` correcto. Cabeceras de seguridad configuradas.

---

## 5. Hallazgos

### P1: alto

#### SEO-001 · El sitemap es estático y se congela en cada build
- **Descripción:** `sitemap.xml` se prerenderiza en el build y no se regenera hasta el siguiente despliegue.
- **Evidencia [BUILD LOCAL, MEDIDO]:** en `.next/prerender-manifest.json`, la ruta `/sitemap.xml` figura con `"compute": "static"` e `"initialRevalidateSeconds": false`. Existe `.next/server/app/sitemap.xml.body`. En `src/app/sitemap.ts` no hay `export const revalidate` ni `dynamic`.
- **Evidencia [PRODUCCIÓN, indicativa]:** el sitemap público listaría 23 URLs de producto, todas con el mismo `lastmod` (`2026-10-28T06:19:18Z`). El build local tiene 24 URLs de producto. Es coherente con un sitemap desfasado, pero **no es prueba**: puede ser otra base de datos o una actualización masiva.
- **Archivo:** `src/app/sitemap.ts`.
- **Causa raíz:** el sitemap consulta Prisma al importarse y Next lo trata como ruta estática.
- **Impacto:** los productos nuevos tardan en descubrirse, los desactivados siguen listados y devuelven 404, lo que genera ruido en Search Console. El problema crece con el catálogo.
- **Severidad:** P1.
- **Solución propuesta:** añadir `export const revalidate = 3600` en `sitemap.ts`, o `dynamic = "force-dynamic"` si prefieres frescura inmediata, y revalidar por etiqueta (`revalidateTag`) al crear, editar o desactivar productos desde el admin. Añadir `lastModified` también a ligas y equipos.
- **Esfuerzo:** S (1–2 h).
- **Criterios de aceptación:** (1) tras activar un producto de prueba, aparece en `/sitemap.xml` en menos de una hora sin redeploy; (2) tras desactivarlo, desaparece; (3) `.next/prerender-manifest.json` ya no muestra `initialRevalidateSeconds: false` para `/sitemap.xml`.

#### SEO-002 · Host canónico `www` frente a dominio raíz: **RESUELTO**
- **Verificación 2026-12-04 (`curl -sI https://flashsports.shop/`):** `HTTP/2 308` con `location: https://www.flashsports.shop/`. El dominio raíz redirige de forma permanente a `www`. La desalineación observada en el build local era propia de ese entorno. Queda como recomendación opcional fijar `NEXT_PUBLIC_SITE_URL` igual en los tres entornos de Vercel.
- **Severidad final:** P3 (preventivo). El texto de abajo describe el riesgo original.

- **Descripción:** la URL pública configurada es `https://www.flashsports.shop`, pero el build local generó `robots.txt` y sitemap con `https://flashsports.shop` (sin `www`). Es posible que ambos hosts respondan con 200 sin redirección.
- **Evidencia [MEDIDO]:** `.env` → `NEXT_PUBLIC_SITE_URL="https://www.flashsports.shop"`. `.next/server/app/robots.txt.body` → `Sitemap: https://flashsports.shop/sitemap.xml`. **[PRODUCCIÓN, indicativa]:** el `robots.txt` leído en el dominio raíz declara `Sitemap: https://www.flashsports.shop/sitemap.xml`, sin indicio de redirección (el resumen de WebFetch no incluye cabeceras).
- **Causa raíz:** el host se toma de `NEXT_PUBLIC_SITE_URL` en tiempo de build. Cualquier build con otra variable cambia canonicals, sitemap y JSON-LD. `resolvePublicOrigin()` valida el formato, pero no que el host sea el esperado.
- **Impacto:** si el dominio raíz no redirige 301 a `www`, hay contenido duplicado entre hosts y las señales se reparten. Si algún despliegue sale con la variable equivocada, todos los canonicals apuntan al host incorrecto.
- **Severidad:** P1 (a confirmar).
- **Solución propuesta:** (1) comprobar con `curl -sI` el estado de ambos hosts; (2) configurar en Vercel la redirección 301 permanente del dominio raíz a `www`; (3) fijar `NEXT_PUBLIC_SITE_URL` en las tres variables de entorno de Vercel; (4) opcionalmente, un test que falle si el origen no coincide con el host esperado.
- **Esfuerzo:** S.
- **Criterios de aceptación:** `curl -sI https://flashsports.shop/` devuelve `301` con `location: https://www.flashsports.shop/`. El sitemap, `robots.txt` y los canonicals de producción usan un único host.

#### SEO-003 · Código HTTP de páginas inexistentes: **VERIFICADO, severidad P3**
- **Verificación 2026-12-04:** `curl -sI https://www.flashsports.shop/productos/no-existe-123` devuelve `HTTP/2 200`. El HTML contiene dos etiquetas: `<meta name="robots" content="noindex"/>` (inyectada por `notFound()`) y `<meta name="robots" content="index, follow"/>` (del layout raíz). Con directivas contradictorias Google aplica la más restrictiva, así que la página queda excluida. No hay riesgo de indexar páginas fantasma.
- **Mejora opcional (P3):** que el código sea 404 real y que no coexistan dos etiquetas `robots`. Exigiría quitar `loading.tsx` y retrasar el primer byte; no compensa hoy.
- **Severidad final:** P3. El texto de abajo describe el riesgo original.

- **Descripción:** `productos/[slug]` y la raíz tienen `loading.tsx`. Con renderizado en streaming, cuando `notFound()` se ejecuta después de enviar el primer fragmento, la respuesta puede salir con **200** en lugar de 404 (Next añade `noindex` en ese caso).
- **Evidencia [CÓDIGO]:** `src/app/productos/[slug]/page.tsx:77-79` (`notFound()`), `src/app/productos/[slug]/loading.tsx`, `src/app/loading.tsx`. `generateMetadata` devuelve título «Producto no encontrado» sin `robots`.
- **Impacto:** si el estado es 200, Google puede tratar los productos desactivados como soft 404, mezclando señales con los enlaces antiguos.
- **Severidad:** P1 hasta verificar; baja a P3 si devuelve 404 real.
- **Verificación:** `curl -sI https://www.flashsports.shop/productos/no-existe-123` y lo mismo con `/ligas/x` y `/equipos/x`.
- **Solución si devuelve 200:** mover la comprobación de existencia antes del primer flush (por ejemplo, en `generateMetadata`/layout del segmento) o eliminar el `loading.tsx` de ese segmento y mantener solo `<Suspense>` en las partes secundarias.
- **Esfuerzo:** S–M.
- **Criterios de aceptación:** un slug inexistente devuelve `404` y contiene `noindex`.

### P2: medio

#### SEO-004 · Títulos con la marca duplicada y demasiado largos
- **Evidencia [CÓDIGO]:** `layout.tsx:42-45` define `template: "%s · Flashsport"`. Pero `ligas/[slug]/page.tsx:32` usa `Camisetas de fútbol de ${league.name} en Colombia | Flashsport`, `equipos/[slug]/page.tsx:34` usa `Camiseta de ${team.name} en Colombia | Flashsport`, y `productos/page.tsx:45` usa `… | Equipos y ligas`. El `template` del layout raíz **sí** se aplica a esas páginas hijas (no a la home, que está en el mismo segmento).
- **Resultado esperado en el HTML [ESTIMADO, por la regla documentada de Next; comprobar en el HTML renderizado]:** `Camisetas de fútbol de La Liga en Colombia | Flashsport · Flashsport`.
- **Impacto:** marca repetida y títulos que superan lo que suele mostrarse en resultados, lo que puede reescribirse y bajar el CTR.
- **Severidad:** P2. **Solución:** quitar el sufijo `| Flashsport` de esos `title` y dejar que lo añada el template. **Esfuerzo:** S (30 min). **Aceptación:** ningún `<title>` contiene la marca dos veces.

#### SEO-005 · `Product` JSON-LD incompleto para resultados enriquecidos de comerciante
- **Evidencia [CÓDIGO]:** `features/seo/domain/product-json-ld.ts:43-57`. Se genera **un `Offer` por variante** (talla) con la misma `url`; no hay `AggregateOffer`, `priceValidUntil`, `shippingDetails` ni `hasMerchantReturnPolicy` (búsqueda sin resultados en `src/`). Tampoco hay GTIN/MPN ni referencias a Merchant Center en el repositorio. `image` incluye solo la imagen principal.
- **Impacto:** Google puede no mostrar precio, envío o devoluciones en el resultado, o interpretar las ofertas repetidas como inconsistentes. La tienda ya tiene políticas públicas (`/envios`, `/cambios-devoluciones`, envío gratis sobre COP 200.000) que no se reflejan en el marcado.
- **Severidad:** P2.
- **Solución:** usar `AggregateOffer` (`lowPrice`, `highPrice`, `offerCount`) o `ProductGroup` con variantes; añadir `shippingDetails` y `hasMerchantReturnPolicy` coherentes con las páginas visibles; incluir varias imágenes; `priceValidUntil` solo si la política de precios lo permite. Confirmar los campos vigentes en la documentación de Google antes de implementar.
- **Esfuerzo:** M. **Aceptación:** el Rich Results Test valida «Fichas de comerciante» sin errores y los datos del marcado coinciden con lo visible.

#### SEO-006 · Todas las páginas públicas se renderizan de forma dinámica por la cookie de moneda
- **Evidencia [CÓDIGO]:** `shared/money/server-helpers.ts:20` llama a `await cookies()` dentro de `getCurrencyContext()`, que se usa en home, catálogo, producto, ligas y equipos. No hay `revalidate`, `generateStaticParams` ni `use cache` en `src/app`. Los datos del catálogo sí están cacheados con `unstable_cache`.
- **Impacto [ESTIMADO]:** el HTML no puede servirse desde la caché del CDN, así que el TTFB depende de la función serverless y la base de datos en cada visita. **No hay medición** que muestre si es un problema real.
- **Severidad:** P2 (condicionado a datos de campo).
- **Solución:** primero medir (SEO-007). Si TTFB/LCP de campo son malos, renderizar el precio por defecto en servidor y resolver la moneda en cliente, o usar las opciones de caché de Next 16 para la parte estática.
- **Esfuerzo:** M–L. **Aceptación:** TTFB de campo (p75) ≤ 800 ms en las plantillas principales, o decisión documentada de no cambiar.

#### SEO-007 · No hay medición de Core Web Vitals ni de campo
- **Evidencia [MEDIDO]:** `IMAGE-PERFORMANCE-REPORT.md` §1 reconoce que «No se midió LCP con Lighthouse/PageSpeed». Las cifras de peso de imágenes son de laboratorio local. El hotfix `images.unoptimized: true` sigue activo en `next.config.mjs`. El backfill de variantes para imágenes ya existentes no está confirmado.
- **Impacto:** no se puede afirmar si LCP, INP y CLS cumplen los umbrales en usuarios reales.
- **Severidad:** P2.
- **Solución:** ejecutar PageSpeed Insights (móvil) sobre home, `/productos`, una ficha y una liga; revisar el informe de Core Web Vitals de Search Console; confirmar que todas las imágenes activas tienen variantes.
- **Esfuerzo:** S. **Aceptación:** tabla de LCP/INP/CLS/TTFB con fecha, URL y origen (laboratorio o campo) en `SEO-IMPLEMENTATION-REPORT.md`.

#### SEO-008 · Páginas de liga con muy poco contenido propio
- **Evidencia [CÓDIGO]:** `ligas/[slug]/page.tsx:62-80` renderiza solo un `h1`, una línea de recuento y la cuadrícula de productos. El texto único está en la meta descripción, no en la página. (La página de equipo no se revisó completa.)
- **Impacto:** poca señal de relevancia y de experiencia para consultas como «camisetas de [liga] Colombia», frente a competidores con guías de tallas y versiones.
- **Severidad:** P2. **Solución:** un bloque breve y útil por liga y equipo (qué versiones hay, guía de tallas, tiempos de envío, enlace a personalización), sin relleno. **Esfuerzo:** M (depende del contenido). **Aceptación:** ≥ 120 palabras únicas y útiles por plantilla, sin repetir entre ligas.

### P3: bajo

| ID | Hallazgo | Evidencia | Solución |
|---|---|---|---|
| SEO-010 | La UI del catálogo siempre añade `page=1` (`product-filters.tsx:45`), así que `?liga=x&page=1` se clasifica como `index` con canonical a `/productos`. La regla de redirección a `/ligas/x` solo se activa con un único parámetro. Además, `liga=a,b` redirigiría a `/ligas/a,b` (404). Solo se llega por URL manual, no por enlaces rastreables | `catalog-indexation.ts:35-47`, `productos/page.tsx:97` | **Precaución:** ignorar `page=1` haría que el filtro de liga de la UI redirija (308) a `/ligas/x` y el usuario perdería la barra de filtros. No aplicar sin decidir ese comportamiento. Alternativa segura: tratar `liga` con coma como `noindex` |
| SEO-011 | `redirect("/caja-misteriosa")` es temporal (307) en lugar de permanente | `productos/[slug]/page.tsx:28,80` | `permanentRedirect` si el cambio es definitivo |
| SEO-012 | `/caja-misteriosa` no tiene canonical, `robots` ni Open Graph | `caja-misteriosa/page.tsx:6-10` | Añadir `alternates.canonical` y OG |
| SEO-013 | `/newsletter/baja` no tiene `noindex`. `/design-system` es accesible en producción (aunque con `noindex`). `robots.txt` no bloquea `/api/` ni `/favoritos` | `newsletter/baja/page.tsx`, `design-system/page.tsx:35`, `robots.ts:12` | `noindex` en la baja, retirar o proteger `/design-system` en producción, ampliar `disallow` |
| SEO-014 | `Organization` sin `logo` ni `sameAs`; `Organization.url` sin barra final y `WebSite.url` con barra; `SearchAction` apunta a `/productos?q=` (que es `noindex`). Verificar si Google aún usa el cuadro de búsqueda del sitio | `layout.tsx:77-110` | Añadir `logo`/`sameAs`, unificar URLs, valorar retirar `SearchAction` |
| SEO-015 | El sitemap declara `priority` (Google lo ignora) y solo los productos llevan `lastModified` | `sitemap.ts:27-59` | Quitar `priority`, añadir `lastModified` a ligas y equipos |
| SEO-016 | Meta `keywords` en todas las páginas (Google no la usa); añade ruido y mantenimiento | `layout.tsx:48`, `keywords.ts` | Opcional: retirar |

---

## 6. Verificaciones pendientes (no pude ejecutarlas)

```bash
# Host canónico
curl -sI https://flashsports.shop/ | head -5
curl -sI https://www.flashsports.shop/ | head -5
# Códigos 404
curl -sI https://www.flashsports.shop/productos/no-existe-123 | head -3
curl -sI https://www.flashsports.shop/ligas/no-existe | head -3
# Títulos reales
curl -s https://www.flashsports.shop/ligas/<slug-de-liga> | grep -o "<title>[^<]*</title>"
# Sitemap vigente
curl -s https://www.flashsports.shop/sitemap.xml | grep -c "<loc>"
```

También hacen falta: PageSpeed Insights móvil de 4 URLs, informe de Core Web Vitals y de cobertura de Search Console, y rendimiento por consulta (clics, impresiones, CTR, posición).

## 7. Límites de esta auditoría

- No se ejecutó la aplicación ni `next build`, para no tocar la base de datos de producción desde el entorno de auditoría.
- WebFetch resume las páginas con un modelo. No sirve para validar JSON-LD, H1 ni cabeceras HTTP. Lo que informó sobre la home en esos puntos **no se usó como evidencia**.
- No se evaluaron competidores, palabras clave ni volúmenes de búsqueda: no hay acceso a Ahrefs, Semrush ni Search Console. No se aporta ninguna cifra de ese tipo.
- Fuera de alcance, observado de paso: `eslint-config-next` está en 14.2.18 mientras `next` es 16.3.3 (desalineación de tooling).

## 8. Indicadores de seguimiento

| Indicador | Fuente | Frecuencia |
|---|---|---|
| Clics, impresiones, CTR y posición media (consultas con «camiseta» + equipo/liga) | Search Console | Semanal |
| Páginas indexadas frente a enviadas en sitemap; exclusiones por «No encontrada (404)» o «Rastreada, sin indexar» | Search Console | Semanal |
| LCP, INP y CLS (p75, campo, móvil) en home, catálogo, ficha | CrUX / Search Console | Mensual |
| Elementos válidos de «Fichas de comerciante» | Search Console / Rich Results Test | Tras cada cambio de schema |
| Ingresos y conversiones del canal orgánico | GA4 (no configurado en el repositorio) | Mensual |

## 9. Conclusiones

El sitio no necesita una reestructuración. Necesita **cerrar tres incertidumbres** (host canónico, códigos 404, sitemap congelado), **medir** el rendimiento en usuarios reales antes de tocar la arquitectura de renderizado, y **completar** títulos, datos estructurados de producto y contenido de ligas y equipos. Lo que hoy es la mejor decisión del proyecto es tener política de indexación y pruebas automáticas: hay que protegerla en cada cambio. Ningún resultado de posicionamiento está garantizado; el plan reduce riesgos y mejora la elegibilidad.
