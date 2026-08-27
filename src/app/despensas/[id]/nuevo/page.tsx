import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ProductForm } from "@/components/product-form";
import { ChevronLeftIcon } from "@/components/icons";

export default async function NuevoProductoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("id, nombre, es_predefinida")
    .or(`pantry_id.eq.${id},pantry_id.is.null`)
    .order("es_predefinida", { ascending: false });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/despensas/${id}`} className="inline-flex items-center gap-1 text-sm text-ink-muted">
          <ChevronLeftIcon className="h-4 w-4" />
          Inicio
        </Link>
        <h1 className="display-serif mt-1 text-2xl font-semibold text-ink">Nuevo producto</h1>
      </div>

      <ProductForm pantryId={id} categories={categories ?? []} />
    </div>
  );
}
