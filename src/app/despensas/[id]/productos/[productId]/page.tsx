import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "@/components/product-form";
import { ChevronLeftIcon, ArrowRightIcon } from "@/components/icons";

export default async function EditarProductoPage({
  params,
}: {
  params: Promise<{ id: string; productId: string }>;
}) {
  const { id, productId } = await params;
  const supabase = await createClient();

  const [{ data: product }, { data: categories }, { data: opened }] = await Promise.all([
    supabase
      .from("products")
      .select("id, nombre, category_id, cantidad, unidad, umbral_alerta, ubicacion, fecha_vencimiento")
      .eq("id", productId)
      .eq("pantry_id", id)
      .single(),
    supabase
      .from("categories")
      .select("id, nombre, es_predefinida")
      .or(`pantry_id.eq.${id},pantry_id.is.null`)
      .order("es_predefinida", { ascending: false }),
    supabase.from("opened_products").select("id").eq("product_id", productId).maybeSingle(),
  ]);

  if (!product) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/despensas/${id}`} className="inline-flex items-center gap-1 text-sm text-ink-muted">
          <ChevronLeftIcon className="h-4 w-4" />
          Inicio
        </Link>
        <h1 className="display-serif mt-1 text-2xl font-semibold text-ink">Editar producto</h1>
      </div>

      {opened ? (
        <Link
          href={`/despensas/${id}/abiertos/${opened.id}`}
          className="flex items-center justify-between rounded-2xl bg-accent-soft px-4 py-3.5 text-sm font-medium text-accent"
        >
          🧊 Ya está marcado como abierto — ver seguimiento
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      ) : (
        <Link
          href={`/despensas/${id}/abiertos/nuevo?product=${productId}`}
          className="flex items-center justify-between rounded-2xl border border-dashed border-border bg-surface px-4 py-3.5 text-sm font-medium text-ink"
        >
          🧊 Marcar como abierto
          <ArrowRightIcon className="h-4 w-4 text-ink-muted" />
        </Link>
      )}

      <ProductForm pantryId={id} categories={categories ?? []} product={product} />
    </div>
  );
}
