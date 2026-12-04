import type { Metadata } from "next";
import { MysteryBoxPicker } from "@/features/products/components/mystery-box-picker";
import { getMysteryBoxPage } from "@/features/products/repositories/product-repository";
import { getCurrencyContext } from "@/shared/money/server-helpers";
import { resolvePublicOrigin } from "@/shared/config/public-origin";

export const metadata: Metadata = {
  title: "Caja misteriosa",
  description:
    "Elige una caja Básica, Estándar o Premium y tu talla. Dentro llega una camiseta sorpresa de esa calidad.",
  alternates: { canonical: `${resolvePublicOrigin()}/caja-misteriosa` },
  openGraph: {
    title: "Caja misteriosa — Flashsport",
    description:
      "Elige una caja Básica, Estándar o Premium y tu talla. Dentro llega una camiseta sorpresa de esa calidad.",
    url: `${resolvePublicOrigin()}/caja-misteriosa`,
    siteName: "Flashsport",
    type: "website",
    locale: "es_CO",
  },
};

export default async function CajaMisteriosaPage() {
  const [box, currency] = await Promise.all([getMysteryBoxPage(), getCurrencyContext()]);
  if (!box || box.variants.length === 0) {
    return (
      <section className="container-page py-16">
        <h1 className="text-3xl font-bold">Caja misteriosa</h1>
        <p className="mt-3 text-muted-foreground">Esta caja no está disponible por ahora.</p>
      </section>
    );
  }
  return <MysteryBoxPicker box={box} currency={currency} />;
}
