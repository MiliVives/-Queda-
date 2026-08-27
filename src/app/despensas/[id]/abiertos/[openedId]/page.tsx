import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { OpenedForm } from "@/components/opened-form";
import { ChevronLeftIcon } from "@/components/icons";

export default async function EditarAbiertoPage({
  params,
}: {
  params: Promise<{ id: string; openedId: string }>;
}) {
  const { id, openedId } = await params;
  const supabase = await createClient();

  const [{ data: opened }, { data: categories }, { data: durations }] = await Promise.all([
    supabase
      .from("opened_products")
      .select("id, product_id, fecha_apertura, ubicacion, fecha_vencimiento_estimada, products(nombre, category_id)")
      .eq("id", openedId)
      .single(),
    supabase.from("categories").select("id, nombre").or(`pantry_id.eq.${id},pantry_id.is.null`),
    supabase.from("category_durations").select("category_id, dias_duracion"),
  ]);

  if (!opened || !opened.products) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/despensas/${id}`} className="inline-flex items-center gap-1 text-sm text-ink-muted">
          <ChevronLeftIcon className="h-4 w-4" />
          Inicio
        </Link>
        <h1 className="display-serif mt-1 text-2xl font-semibold text-ink">Editar abierto</h1>
      </div>

      <OpenedForm
        pantryId={id}
        products={[]}
        categories={categories ?? []}
        durations={durations ?? []}
        existing={{
          id: opened.id,
          productId: opened.product_id,
          productNombre: opened.products.nombre,
          fecha_apertura: opened.fecha_apertura,
          ubicacion: opened.ubicacion,
          fecha_vencimiento_estimada: opened.fecha_vencimiento_estimada,
        }}
      />
    </div>
  );
}
