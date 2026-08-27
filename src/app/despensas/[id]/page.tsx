import { createClient } from "@/lib/supabase/server";
import { StockTabs } from "@/components/stock-tabs";
import { InviteBanner } from "@/components/invite-banner";
import { LowStockCard } from "@/components/low-stock-card";

export default async function PantryHomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: products }, { data: categories }, { data: pantry }, { data: membership }] = await Promise.all([
    supabase
      .from("products")
      .select("id, nombre, cantidad, unidad, umbral_alerta, category_id, ubicacion, fecha_vencimiento")
      .eq("pantry_id", id),
    supabase
      .from("categories")
      .select("id, nombre, es_predefinida")
      .or(`pantry_id.eq.${id},pantry_id.is.null`)
      .order("es_predefinida", { ascending: false }),
    supabase.from("pantries").select("nombre").eq("id", id).single(),
    user
      ? supabase.from("pantry_members").select("rol").eq("pantry_id", id).eq("user_id", user.id).single()
      : Promise.resolve({ data: null }),
  ]);

  const items = products ?? [];
  const productIds = items.map((p) => p.id);

  const { data: opened } =
    productIds.length > 0
      ? await supabase
          .from("opened_products")
          .select("id, product_id, fecha_apertura, ubicacion, fecha_vencimiento_estimada")
          .in("product_id", productIds)
      : { data: [] };

  const needsRestockCount = items.filter(
    (p) => p.cantidad <= 0 || (p.umbral_alerta != null && p.cantidad <= p.umbral_alerta),
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-serif text-2xl font-semibold text-ink">Inicio</h1>
        <p className="text-sm text-ink-muted">El stock de tu despensa.</p>
      </div>

      <LowStockCard pantryId={id} count={needsRestockCount} />

      {items.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <p className="display-serif text-2xl font-semibold text-ink">{items.length}</p>
            <p className="mt-0.5 text-xs text-ink-muted">Productos en stock</p>
          </div>
          <div className="rounded-2xl bg-accent-soft p-4">
            <p className="display-serif text-2xl font-semibold text-accent">{needsRestockCount}</p>
            <p className="mt-0.5 text-xs text-accent/80">Por reponer</p>
          </div>
        </div>
      )}

      {membership?.rol === "dueño" && <InviteBanner pantryId={id} pantryName={pantry?.nombre ?? ""} />}

      <StockTabs pantryId={id} products={items} categories={categories ?? []} opened={opened ?? []} />
    </div>
  );
}
