import { createClient } from "@/lib/supabase/server";
import { ProductList } from "@/components/product-list";

export default async function ListaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from("products")
      .select("id, nombre, cantidad, unidad, umbral_alerta, category_id, ubicacion, fecha_vencimiento")
      .eq("pantry_id", id),
    supabase
      .from("categories")
      .select("id, nombre, es_predefinida")
      .or(`pantry_id.eq.${id},pantry_id.is.null`)
      .order("es_predefinida", { ascending: false }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-serif text-2xl font-semibold text-ink">Lista</h1>
        <p className="text-sm text-ink-muted">Lo que conviene reponer, según tu stock actual.</p>
      </div>

      <ProductList pantryId={id} initialProducts={products ?? []} categories={categories ?? []} onlyAlerts />
    </div>
  );
}
