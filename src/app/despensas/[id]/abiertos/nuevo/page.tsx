import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { OpenedForm } from "@/components/opened-form";
import { ChevronLeftIcon } from "@/components/icons";

export default async function NuevoAbiertoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ product?: string }>;
}) {
  const { id } = await params;
  const { product: initialProductId } = await searchParams;
  const supabase = await createClient();

  const [{ data: products }, { data: categories }, { data: opened }, { data: durations }] = await Promise.all([
    supabase.from("products").select("id, nombre, category_id, ubicacion").eq("pantry_id", id),
    supabase
      .from("categories")
      .select("id, nombre")
      .or(`pantry_id.eq.${id},pantry_id.is.null`),
    supabase.from("opened_products").select("product_id"),
    supabase.from("category_durations").select("category_id, dias_duracion"),
  ]);

  const openedProductIds = new Set((opened ?? []).map((o) => o.product_id));
  const eligibleProducts = (products ?? []).filter((p) => !openedProductIds.has(p.id));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/despensas/${id}`} className="inline-flex items-center gap-1 text-sm text-ink-muted">
          <ChevronLeftIcon className="h-4 w-4" />
          Inicio
        </Link>
        <h1 className="display-serif mt-1 text-2xl font-semibold text-ink">Marcar como abierto</h1>
      </div>

      <OpenedForm
        pantryId={id}
        products={eligibleProducts}
        categories={categories ?? []}
        durations={durations ?? []}
        initialProductId={initialProductId}
      />
    </div>
  );
}
