"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { preload } from "react-dom";
import { cn } from "@/lib/utils";
import { responsiveImageSource } from "@/shared/images/image-variants";

type ProductImageProps = Omit<ImageProps, "src"> & {
  src?: string | null;
  /** ProductImage.variants (JSON). Si es válido se sirve un srcset de WebP pre-generados. */
  variants?: unknown;
  fallbackLabel?: string;
  containerClassName?: string;
};

const FILL_STYLE = { position: "absolute", inset: 0, width: "100%", height: "100%", color: "transparent" } as const;

/**
 * Image wrapper used by public catalog surfaces; broken URLs never leave a broken-image icon.
 *
 * Con `images.unoptimized: true`, next/image no genera srcset, así que cuando
 * la imagen tiene variantes se renderiza un <img> nativo con srcset/sizes reales
 * (sin /_next/image). Cadena de fallback: variante → original → etiqueta.
 * `priority` = recurso LCP: carga eager + fetchpriority=high + preload responsivo.
 */
export function ProductImage({
  src,
  variants,
  alt,
  fallbackLabel = "Imagen no disponible",
  className,
  containerClassName,
  fill,
  priority,
  sizes,
  loading,
  fetchPriority,
  width,
  height,
  ...props
}: ProductImageProps) {
  const [stage, setStage] = useState<"variant" | "original" | "failed">("variant");
  const responsive = src ? responsiveImageSource(src, variants) : null;
  const useVariants = Boolean(responsive?.srcSet) && stage === "variant";
  const showFallback = !src || stage === "failed";

  if (useVariants && priority && responsive) {
    // Se emite en el <head> del HTML inicial; mismo srcset/sizes que el <img> ⇒ sin descarga duplicada.
    preload(responsive.src, {
      as: "image",
      imageSrcSet: responsive.srcSet,
      imageSizes: sizes,
      fetchPriority: "high",
    });
  }

  return (
    <div className={cn(fill ? "absolute inset-0" : "relative", containerClassName)}>
      {showFallback ? (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full min-h-24 w-full items-center justify-center bg-secondary px-3 text-center text-sm text-muted-foreground"
        >
          {fallbackLabel}
        </div>
      ) : useVariants && responsive ? (
        // eslint-disable-next-line @next/next/no-img-element -- srcset propio: next/image no lo genera con unoptimized
        <img
          src={responsive.src}
          srcSet={responsive.srcSet}
          sizes={sizes}
          alt={alt}
          width={fill ? undefined : (width ?? responsive.width)}
          height={fill ? undefined : (height ?? responsive.height)}
          loading={priority ? "eager" : (loading ?? "lazy")}
          fetchPriority={priority ? "high" : fetchPriority}
          decoding="async"
          className={className}
          style={fill ? FILL_STYLE : props.style}
          onError={() => setStage("original")}
        />
      ) : (
        <Image
          {...props}
          src={src}
          alt={alt}
          fill={fill}
          width={width}
          height={height}
          sizes={sizes}
          loading={loading}
          fetchPriority={fetchPriority}
          priority={priority}
          className={className}
          onError={() => setStage("failed")}
        />
      )}
    </div>
  );
}
