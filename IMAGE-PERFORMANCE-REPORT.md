# IMAGE-PERFORMANCE-REPORT — Flashsport

Fecha: 2026-11-19 · Rama: `main` (cambios sin commit) · Next.js 16.3.3

## 1. Resumen ejecutivo

- Las imágenes de producto se sirven ahora como **variantes WebP pre-generadas** (400 / 640 / 828 / 1200 px) con `srcset` y `sizes` reales. No pasan por `/_next/image`, y `images.unoptimized: true` sigue activo.
- Las variantes se generan **una sola vez por versión de imagen**: al subir o importar, y con un backfill controlado para las ya existentes. Se guardan en Supabase Storage bajo `variants/` con el hash del contenido en la ruta y caché de 1 año. **Los originales no se tocaron.**
- El recurso LCP de cada página tiene la prioridad correcta: `fetchpriority="high"`, carga eager y preload responsivo, aplicado a **una sola** imagen por página.
- Peso de imágenes medido (móvil 375×812 @2x, caché fría, mismas imágenes que en la medición base):

| Página | Antes | Después | Reducción |
|---|---|---|---|
| `/productos` (8 imágenes iniciales) | 1.062 KB | 63 KB | −94 % |
| Inicio (5 imágenes iniciales) | 609 KB | 84 KB | −86 % |
| Ficha (imagen principal) | 79 KB | 13 KB | −84 % |
| Imagen LCP del catálogo | 80 KB | 5,5 KB | −93 % |

- **No se midió LCP con Lighthouse/PageSpeed.** Lighthouse no está instalado y las mediciones locales sin limitación de red no son comparables con PSI móvil. Hay que validar con PSI después del despliegue (ver §9).

## 2. Diagnóstico y causas identificadas

| Hallazgo | Evidencia |
|---|---|
| Con `unoptimized: true`, `next/image` **no genera `srcset`**: cada tarjeta descargaba el original completo. `sizes` no tenía ningún efecto. | `node_modules/next/dist/shared/lib/get-img-props.js` → `generateImgAttrs()` devuelve solo `src` cuando `unoptimized` |
| Originales de 704–1920 px (la mayoría ~1300×1600), con una mediana de 148 KB y un máximo de 365 KB, mostrados a **135 px CSS** en tarjetas móviles | Inventario del bucket: 75 archivos, 12,9 MB · medición del DOM |
| La imagen LCP del catálogo (primera tarjeta) era un JPG de 1349 px renderizado a 138 px, sin `fetchpriority` | `PerformanceObserver` LCP en `/productos` |
| `priority` en las **4** primeras tarjetas: 4 preloads compitiendo, todos sin `fetchpriority` | `link[rel=preload][as=image]` en el HTML |
| Caché de originales: `cache-control: public, max-age=3600` (1 h) | Cabeceras de Supabase (explica «Efficient cache lifetimes») |
| Las **transformaciones de imagen de Supabase no están habilitadas** en este plan | `/storage/v1/render/image/...` → `403 FeatureNotEnabled` |
| `replaceProductImage` sobrescribe el original en la **misma ruta** | `image-storage.ts` (`upsert: true`) ⇒ los originales no se pueden cachear como inmutables |
| `sharp` ya es dependencia (se usaba para convertir AVIF a WebP) | `package.json`, `asStoredImage()` |

**Sobre 9,3 s frente a 920 ms:** no tengo los informes originales, así que no puedo confirmar a qué medición corresponde cada cifra. Lo más probable es que los 9,3 s sean del laboratorio móvil de PSI, que simula Slow 4G (~1,6 Mbps, RTT de 150 ms) y CPU ×4. Con ~2,7 MB de imágenes y 4 preloads de 80–340 KB compitiendo, ese valor es coherente. Los 920 ms serían de otra ejecución: escritorio, otra URL, datos de campo, o el desglose de subpartes de LCP de otra imagen. Queda **sin verificar**.

## 3. Arquitectura anterior

```
Supabase Storage (original JPG/WebP, max-age=3600)
        │  url pública en ProductImage.url
        ▼
next/image (unoptimized: true) → <img src="original"> sin srcset
```

## 4. Arquitectura nueva

```
Subida/Importación ──► original (sin cambios) ──► sharp ×4 anchos ──► Storage variants/{productId}/{imageId}-{hash}-w{W}.webp
                                                                    (cache-control: max-age=31536000)
                                                      └──► ProductImage.variants (JSONB)

Render: ProductImage({ src, variants, sizes, priority })
  ├─ variants válido → <img srcset="…w400 400w, …w640 640w, …w828 828w, …w1200 1200w" sizes=… width/height>
  │                    priority ⇒ eager + fetchpriority=high + ReactDOM.preload(imageSrcSet, imageSizes)
  ├─ sin variants   → next/image con la url original (comportamiento anterior)
  └─ error de carga → variante → original → etiqueta «Sin imagen»
```

Decisiones:
- **Sharp + Storage** en lugar de transformaciones de Supabase: no están disponibles en el plan actual y además cobran por transformación, el mismo problema de cuota que tuvimos con Vercel. No hace falta ningún servicio nuevo.
- **Solo WebP:** AVIF ahorra unos 3 KB por imagen a 400 px (medido: 7 KB frente a 10 KB). No compensa duplicar el almacenamiento ni la complejidad.
- **`<img>` nativo** solo cuando hay variantes: es la única forma de obtener un `srcset` real con `unoptimized` global, y conserva el fallback de `next/image`.
- **Sin recortes:** solo `resize({ width, withoutEnlargement: true })`. Se conserva la proporción y los escudos y patrocinadores quedan intactos (verificado visualmente).

## 5. Archivos modificados

**Nuevos**
- `src/shared/images/image-variants.ts`: tipos, validación del JSON y construcción de `src`/`srcSet`. Puro, válido en cliente y servidor.
- `src/features/products/services/image-variant-generator.ts`: sharp, hash, anchos y subida con limpieza si una falla.
- `src/features/products/services/image-variant-service.ts`: adaptador de Supabase y Prisma, `tryGenerateVariants` (best-effort) y limpieza.
- `src/features/products/domain/card-image-sizes.ts`: valores de `sizes` medidos sobre el layout real.
- `scripts/generate-image-variants.ts` y el script npm `images:variants`: backfill en dry-run por defecto.
- `tests/image-variants.test.ts`: 10 tests.

**Modificados**
- `prisma/schema.prisma`: `ProductImage.variants Json?` (columna aditiva y nullable).
- `src/shared/ui/product-image.tsx`: `srcset`, prioridad LCP y cadena de fallback.
- `src/features/products/services/image-storage.ts`: genera variantes al subir o reemplazar y las limpia al borrar.
- `src/features/import/server/import-service.ts` y `url-import-actions.ts`: variantes en las importaciones (best-effort).
- `src/features/products/repositories/product-repository.ts`: `select` de `variants` y claves de caché subidas (`products-v4`, `product-by-slug-v2`, `featured-products-v2`).
- `src/features/products/repositories/homepage-carousel-repository.ts` y `domain/homepage-carousel-slides.ts`: variantes en el coverflow (caché `v2`).
- `src/features/products/types/product-types.ts`: `primaryImage.variants?`.
- `src/features/products/components/product-card.tsx`, `product-grid.tsx`, `product-gallery.tsx`, `featured-coverflow-carousel.tsx`, `src/components/home/hero-product.tsx`, `src/app/productos/page.tsx`: pasan `variants`, `sizes` medidos y prioridad solo en la imagen LCP.
- `tests/featured-coverflow-ui.test.ts`: la aserción ahora acepta `ProductImage`, que envuelve `next/image`.
- `package.json`: script `images:variants`.

No se tocaron pagos (Bold), pedidos, inventario, autenticación, precios, cupones, newsletter ni SEO. `next.config.mjs` queda igual (`unoptimized: true`).

## 6. Estrategia de generación de variantes

| Ancho | Uso principal | Peso medio (25 imágenes) |
|---|---|---|
| 400 | Tarjetas en móvil (135–154 px CSS @2–3x) | 10 KB |
| 640 | Hero y coverflow en móvil, tarjetas @3x | 21 KB |
| 828 | Ficha en móvil (343 px @2x), tarjetas en escritorio @2x | 31 KB |
| 1200 | Ficha en escritorio (584 px @2x) | 52 KB |

- Nunca se amplía: un original de 768 px genera solo 400 y 640.
- El **momento de generación** es al subir o importar, dentro de la misma acción del servidor y antes de revalidar la caché. Si falla, la subida **no** se bloquea: se sirve el original y `npm run images:variants` (solo procesa las faltantes) lo completa después.
- El **backfill ya ejecutado**, con tu aprobación:
  - Columna creada con `ALTER TABLE "ProductImage" ADD COLUMN IF NOT EXISTS "variants" JSONB;`.
  - Dry-run: 25/25 OK, 2,4 MB estimados.
  - `--apply`: 25/25 OK, 69 s, 90 archivos, 2,41 MB.
  - Originales verificados después: 75 archivos y 12,9 MB, ninguno modificado hoy.
- La operación es idempotente: misma imagen y mismo contenido dan la misma ruta (`upsert`). Al reemplazar una foto cambia el hash y se generan URLs nuevas; las anteriores se borran.

## 7. Política de caché

| Recurso | Cache-Control | Motivo |
|---|---|---|
| Variantes `variants/...-{hash}-w{W}.webp` | `public, max-age=31536000` | La URL cambia con el contenido, así que es segura como inmutable. Verificado: CDN `HIT` en la segunda petición. |
| Originales `products/...` | `max-age=3600` (sin cambios) | `replaceProductImage` sobrescribe la misma ruta, así que una caché larga serviría fotos viejas |
| Páginas, APIs y auth | Sin cambios | No se modificaron cabeceras globales |

Las claves de `unstable_cache` de las consultas cuyo formato cambió se subieron de versión, para que el despliegue no reutilice datos cacheados sin `variants`.

## 8. Resultados de pruebas

| Check | Resultado |
|---|---|
| `tsc --noEmit` | ✅ 0 errores |
| `npm run lint` | ✅ 0 errores, 2 avisos que ya existían (no son de este cambio) |
| `npm test` | 758 tests: 749 pasan y 9 fallan. **Los mismos 9 fallan en `main` sin estos cambios** (comparado con `git stash`): navbar, admin shell, hero, marquee, Bold, catálogo y agotados. No hay fallos nuevos. |
| Tests nuevos `image-variants.test.ts` | ✅ 10/10: validación del JSON, fallback al original, `srcset` real sin `/_next/image`, sin ampliación, proporción, WebP, hash y limpieza tras un fallo de subida |
| `next build` | ✅ 49/49 páginas, sin errores de Prisma una vez creada la columna |
| Navegador (build de producción local) | ✅ Ver la tabla siguiente |

| Escenario | Resultado |
|---|---|
| Catálogo móvil | Primera tarjeta: `w400.webp`, `fetchpriority=high`, eager, 1 preload de prioridad alta. Tarjetas 2–4 eager y el resto lazy. 0 rotas. |
| Catálogo escritorio (1440) | Variantes 828/1200 según la densidad, sin regresión visual (captura revisada) |
| Inicio móvil | Hero `w640` (265 px CSS) con `fetchpriority=high` y preload, coverflow `w640`. El LCP móvil es el texto del hero, no una imagen. |
| Ficha móvil y escritorio | Imagen principal = LCP: `w828` en móvil y `w1200` en escritorio, `fetchpriority=high` |
| Producto con 2 imágenes (Barcelona visitante) | Cambio de foto correcto («2 de 2»). Miniaturas ocultas en ≤391 px, que no se descargan. |
| Carrito | Funciona, con el original (ver pendientes) |
| Producto sin imágenes | No hay ninguno en la BD (consultado). El fallback está cubierto por tests: `src` nulo muestra la etiqueta y `variants` nulo usa el original. |
| Solicitudes a `/_next/image` | **0** en todas las páginas |

## 9. Comparativa de rendimiento

- **Bytes de imagen:** ver la tabla del §1. Se calcularon con caché fría: para cada imagen solicitada, el candidato que elige el navegador (el menor ≥ ancho renderizado × DPR) y su tamaño real descargado con curl. En sesiones con caché caliente, Chrome reutiliza a veces una variante mayor ya descargada, lo cual es normal y no genera descargas extra.
- **LCP:** no hay una medición comparable con PSI. Lo que sí está verificado es que el elemento LCP del catálogo pasó de 80 KB a 5,5 KB y tiene `fetchpriority=high` con un único preload. Eso responde a los tres avisos de PSI: «Improve image delivery», «LCP request discovery» y, para las variantes, «cache lifetimes».
- **Pendiente tras el despliegue:** 3 ejecuciones de PSI móvil en `/productos` y en `/`, y comparar la mediana con los 9,3 s iniciales.

## 10. Riesgos y limitaciones

1. **No uses `prisma db push` contra producción.** La BD tiene una desviación previa al esquema: `NewsletterSubscriber.welcomeStatus`, `welcomeClaimedAt` y su índice no están en `schema.prisma`, y `db push` **los borraría**. Por eso se aplicó solo el `ALTER` aditivo. Cualquier otra base de datos (preview o staging) necesita ese mismo `ALTER` **antes** de desplegar este código. Sin la columna, las páginas del catálogo fallan (se comprobó en el build).
2. **Subidas en el admin más lentas:** sharp a 4 anchos más 4 subidas añaden ~1–3 s por imagen.
3. Las imágenes cuyo original mide <828 px (4 de 25) tienen como máximo una variante de 640 px. En la ficha a @2x eso es ~1,9x de densidad, sin diferencia visible apreciable.
4. Si la generación falla en una subida, esa imagen se sirve con el original hasta que se ejecute `npm run images:variants`.
5. Las variantes viejas al reemplazar una foto se borran en modo best-effort. Un fallo puntual dejaría archivos huérfanos pequeños.
6. Hay 75 archivos en el bucket para 25 filas de `ProductImage` (~50 originales huérfanos de antes). **No se tocaron.**

## 11. Procedimiento de rollback

1. **Código:** revertir el commit de este cambio y redesplegar. El código anterior ignora la columna `variants` y los archivos `variants/`, y vuelve a servir los originales. `unoptimized: true` se mantiene.
2. **Datos (opcional, no es necesario para el rollback):**
   - `ALTER TABLE "ProductImage" DROP COLUMN "variants";`, solo después de revertir el código.
   - Borrar el prefijo `variants/` del bucket `product-images` (2,4 MB).
3. En ningún caso hace falta restaurar originales, porque no se modificaron.

## 12. Próximos pasos

1. **Desplegar con tu aprobación** (la columna y el backfill ya están aplicados en producción, así que el orden es seguro):
   ```bash
   git push origin main
   ```
   Después: comprobar en `https://www.flashsports.shop/productos` que los `<img>` tienen `srcset` con `.../variants/...-w400.webp` y que no hay ninguna petición a `/_next/image`.
2. Medir con PSI móvil (3 ejecuciones) y comparar con la línea base.
3. Miniaturas del carrito, checkout, favoritos y «vistos recientemente»: siguen usando el original (1349 px para 52–80 px). La URL se guarda en la línea del carrito o en referencias locales; usar la variante de 400 px requiere tocar el flujo de carrito y checkout, que se dejó fuera de este alcance a propósito.
4. Reconciliar la desviación de esquema de `NewsletterSubscriber` (añadir los campos a `schema.prisma`) para que `db push` vuelva a ser seguro.
5. Revisar y limpiar los ~50 originales huérfanos del bucket, previa aprobación.
6. Opcional: incluir el ancho original como variante cuando sea menor de 828 px.
