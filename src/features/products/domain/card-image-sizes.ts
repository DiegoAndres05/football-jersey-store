/**
 * Atributo `sizes` de las imágenes de tarjeta, medido sobre el layout real
 * (grid 2 columnas en móvil / 3 en ≥md, contenedor con ancho máximo).
 * Si cambia el grid, volver a medir: un `sizes` sobredimensionado hace que el
 * navegador descargue una variante más grande de la necesaria.
 */

/** Grid a ancho completo (home, ligas, equipos, relacionados): 375→135px, 768→199, 1024→279, ≥1280→366. */
export const PRODUCT_CARD_IMAGE_SIZES = "(max-width: 767px) calc(50vw - 3rem), (max-width: 1279px) 28vw, 23rem";

/** Catálogo /productos con barra lateral de filtros: 375→135px, 768→199, 1024→183, ≥1280→270. */
export const CATALOG_CARD_IMAGE_SIZES =
  "(max-width: 767px) calc(50vw - 3rem), (max-width: 1023px) 26vw, (max-width: 1279px) 21vw, 17rem";
