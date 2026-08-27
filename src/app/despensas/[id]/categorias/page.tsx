import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CategoryManager } from "@/components/category-manager";
import { ChevronLeftIcon } from "@/components/icons";

export default async function CategoriasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: categories } = await supabase
    .from("categories")
    .select("id, nombre, es_predefinida")
    .or(`pantry_id.eq.${id},pantry_id.is.null`)
    .order("es_predefinida", { ascending: false })
    .order("nombre");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/despensas/${id}/perfil`} className="inline-flex items-center gap-1 text-sm text-ink-muted">
          <ChevronLeftIcon className="h-4 w-4" />
          Perfil
        </Link>
        <h1 className="display-serif mt-1 text-2xl font-semibold text-ink">Categorías</h1>
        <p className="text-sm text-ink-muted">Las predefinidas son compartidas; las propias son solo de esta despensa.</p>
      </div>

      <CategoryManager pantryId={id} categories={categories ?? []} />
    </div>
  );
}
