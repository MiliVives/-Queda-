import { createClient } from "@/lib/supabase/server";
import { iconForCategory } from "@/lib/category-icons";
import { freshnessStatus } from "@/lib/expiration";

export default async function EstadisticasPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: products }, { data: categories }] = await Promise.all([
    supabase
      .from("products")
      .select("id, nombre, cantidad, unidad, umbral_alerta, category_id, fecha_vencimiento")
      .eq("pantry_id", id),
    supabase.from("categories").select("id, nombre").or(`pantry_id.eq.${id},pantry_id.is.null`),
  ]);

  const items = products ?? [];
  const categoryById = new Map((categories ?? []).map((c) => [c.id, c.nombre]));

  const sinStock = items.filter((p) => p.cantidad <= 0);
  const stockBajo = items.filter((p) => p.umbral_alerta != null && p.cantidad > 0 && p.cantidad <= p.umbral_alerta);

  const vencidos = items.filter((p) => p.cantidad > 0 && freshnessStatus(p.fecha_vencimiento) === "vencido");
  const porVencer = items.filter((p) => p.cantidad > 0 && freshnessStatus(p.fecha_vencimiento) === "consumir_pronto");

  const porCategoria = new Map<string, number>();
  for (const p of items) {
    const nombre = categoryById.get(p.category_id ?? "") ?? "Sin categoría";
    porCategoria.set(nombre, (porCategoria.get(nombre) ?? 0) + 1);
  }
  const desglose = [...porCategoria.entries()].sort((a, b) => b[1] - a[1]);
  const maxCount = Math.max(1, ...desglose.map(([, n]) => n));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-serif text-2xl font-semibold text-ink">Estadísticas</h1>
        <p className="text-sm text-ink-muted">Un vistazo al stock actual de tu despensa.</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <p className="display-serif text-2xl font-semibold text-ink">{items.length}</p>
          <p className="mt-0.5 text-xs text-ink-muted">Productos en total</p>
        </div>
        <div className="rounded-2xl bg-accent-soft p-4">
          <p className="display-serif text-2xl font-semibold text-accent">{stockBajo.length + sinStock.length}</p>
          <p className="mt-0.5 text-xs text-accent/80">Necesitan reposición</p>
        </div>
      </div>

      {(stockBajo.length > 0 || sinStock.length > 0) && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="h-4 w-1 rounded-full bg-danger" />
            <h2 className="text-sm font-semibold text-ink">Alertas de stock</h2>
          </div>
          <div className="flex flex-col gap-2">
            {[...sinStock, ...stockBajo].map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm shadow-black/[0.02]"
              >
                <span className="flex items-center gap-2 text-ink">
                  <span>{iconForCategory(categoryById.get(p.category_id ?? ""))}</span>
                  {p.nombre}
                </span>
                {p.cantidad <= 0 ? (
                  <span className="rounded-full bg-danger-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-danger">
                    Sin stock
                  </span>
                ) : (
                  <span className="rounded-full bg-warning-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
                    Queda poco
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {(vencidos.length > 0 || porVencer.length > 0) && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="h-4 w-1 rounded-full bg-warning" />
            <h2 className="text-sm font-semibold text-ink">Vencimientos próximos</h2>
          </div>
          <div className="flex flex-col gap-2">
            {[...vencidos, ...porVencer].map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm shadow-black/[0.02]"
              >
                <span className="flex items-center gap-2 text-ink">
                  <span>{iconForCategory(categoryById.get(p.category_id ?? ""))}</span>
                  {p.nombre}
                </span>
                {p.cantidad > 0 && freshnessStatus(p.fecha_vencimiento) === "vencido" ? (
                  <span className="rounded-full bg-danger-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-danger">
                    Venció
                  </span>
                ) : (
                  <span className="rounded-full bg-warning-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
                    Vence pronto
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {desglose.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="h-4 w-1 rounded-full bg-brand" />
            <h2 className="text-sm font-semibold text-ink">Productos por categoría</h2>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4">
            {desglose.map(([nombre, count]) => (
              <div key={nombre} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate text-sm text-ink">
                  {iconForCategory(nombre)} {nombre}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </div>
                <span className="w-4 shrink-0 text-right text-sm text-ink-muted">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {items.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
          <p className="display-serif text-lg text-ink">Todavía no hay datos</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">
            Cargá productos en Inicio para ver estadísticas acá.
          </p>
        </div>
      )}

      <p className="text-center text-xs text-ink-muted">
        El historial de consumo y las tendencias en el tiempo llegan en una próxima etapa.
      </p>
    </div>
  );
}
