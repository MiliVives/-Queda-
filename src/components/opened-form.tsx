"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iconForCategory } from "@/lib/category-icons";
import { LOCATIONS, type Location } from "@/lib/location";
import { addDaysISO, inferDurationDays, todayISO, type CategoryDuration } from "@/lib/expiration";
import { SearchIcon, TrashIcon } from "@/components/icons";

type ProductOption = { id: string; nombre: string; category_id: string | null; ubicacion: Location | null };
type Category = { id: string; nombre: string };

type Existing = {
  id: string;
  productId: string;
  productNombre: string;
  fecha_apertura: string;
  ubicacion: Location;
  fecha_vencimiento_estimada: string | null;
};

function suggestVencimiento(categoryId: string | null, fromDate: string, durations: CategoryDuration[]) {
  const days = inferDurationDays(categoryId, durations);
  return addDaysISO(fromDate, days);
}

export function OpenedForm({
  pantryId,
  products,
  categories,
  durations,
  existing,
  initialProductId,
}: {
  pantryId: string;
  products: ProductOption[];
  categories: Category[];
  durations: CategoryDuration[];
  existing?: Existing;
  initialProductId?: string;
}) {
  const isEdit = Boolean(existing);
  const preselected = !isEdit ? products.find((p) => p.id === initialProductId) : undefined;
  const router = useRouter();

  const [productId, setProductId] = useState<string | null>(existing?.productId ?? preselected?.id ?? null);
  const [showPicker, setShowPicker] = useState(!isEdit && !preselected);
  const [search, setSearch] = useState("");
  const [ubicacion, setUbicacion] = useState<Location>(existing?.ubicacion ?? preselected?.ubicacion ?? "heladera");
  const [fechaApertura, setFechaApertura] = useState(existing?.fecha_apertura ?? todayISO());
  const [fechaVencimiento, setFechaVencimiento] = useState(() => {
    if (existing) return existing.fecha_vencimiento_estimada ?? "";
    if (preselected) return suggestVencimiento(preselected.category_id, todayISO(), durations);
    return "";
  });
  const [manualOverride, setManualOverride] = useState(isEdit);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === productId) ?? preselected;
  const filteredProducts = products.filter((p) => p.nombre.toLowerCase().includes(search.trim().toLowerCase()));

  function handlePickProduct(p: ProductOption) {
    setProductId(p.id);
    setShowPicker(false);
    if (p.ubicacion) setUbicacion(p.ubicacion);
    if (!manualOverride) {
      setFechaVencimiento(suggestVencimiento(p.category_id, fechaApertura, durations));
    }
  }

  function handleFechaAperturaChange(value: string) {
    setFechaApertura(value);
    if (!manualOverride && selectedProduct) {
      setFechaVencimiento(suggestVencimiento(selectedProduct.category_id, value, durations));
    }
  }

  function handleFechaVencimientoChange(value: string) {
    setFechaVencimiento(value);
    setManualOverride(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isEdit && !productId) return;

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const payload = {
      ubicacion,
      fecha_apertura: fechaApertura,
      fecha_vencimiento_estimada: fechaVencimiento || null,
      fuente_estimacion: manualOverride ? ("usuario" as const) : ("inferida" as const),
    };

    const { error } = isEdit
      ? await supabase.from("opened_products").update(payload).eq("id", existing!.id)
      : await supabase.from("opened_products").insert({ ...payload, product_id: productId! });

    setLoading(false);

    if (error) {
      setError(isEdit ? "No se pudo guardar." : "No se pudo marcar como abierto. ¿Ya estaba abierto?");
      return;
    }

    router.push(`/despensas/${pantryId}`);
    router.refresh();
  }

  async function handleDelete() {
    if (!existing) return;
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase.from("opened_products").delete().eq("id", existing.id);
    setDeleting(false);

    if (error) {
      setError("No se pudo marcar como terminado.");
      return;
    }

    router.push(`/despensas/${pantryId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Producto</span>

        {!showPicker && selectedProduct ? (
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-3">
            <span className="flex items-center gap-2.5">
              <span>{iconForCategory(categories.find((c) => c.id === selectedProduct.category_id)?.nombre)}</span>
              <span className="font-medium text-ink">
                {isEdit ? existing!.productNombre : selectedProduct.nombre}
              </span>
            </span>
            {!isEdit && (
              <button
                type="button"
                onClick={() => setShowPicker(true)}
                className="text-xs font-medium text-brand"
              >
                Cambiar
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar producto..."
                className="w-full rounded-xl border border-border bg-surface py-2.5 pr-3 pl-10 text-sm text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
              />
            </div>
            <div className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-2xl border border-border bg-surface p-1.5">
              {filteredProducts.length === 0 && (
                <p className="px-3 py-4 text-center text-sm text-ink-muted">
                  {products.length === 0 ? "Todos tus productos ya están marcados como abiertos." : "Sin resultados."}
                </p>
              )}
              {filteredProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handlePickProduct(p)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    productId === p.id ? "bg-brand text-brand-foreground" : "text-ink hover:bg-surface-muted"
                  }`}
                >
                  <span>{iconForCategory(categories.find((c) => c.id === p.category_id)?.nombre)}</span>
                  {p.nombre}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Ubicación</span>
        <div className="grid grid-cols-2 gap-2">
          {LOCATIONS.map((l) => (
            <button
              key={l.value}
              type="button"
              onClick={() => setUbicacion(l.value)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition ${
                ubicacion === l.value ? "border-brand bg-brand text-brand-foreground" : "border-border bg-surface text-ink-muted"
              }`}
            >
              <span>{l.emoji}</span>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-4">
        <label className="flex flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Fecha de apertura</span>
          <input
            type="date"
            value={fechaApertura}
            onChange={(e) => handleFechaAperturaChange(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </label>

        <label className="flex flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Vence aprox.</span>
          <input
            type="date"
            value={fechaVencimiento}
            onChange={(e) => handleFechaVencimientoChange(e.target.value)}
            className="rounded-xl border border-border bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
        </label>
      </div>

      <p className="-mt-3 text-xs text-ink-muted">
        {manualOverride
          ? "Fecha puesta a mano."
          : "Sugerida automáticamente según la categoría — la podés cambiar."}
      </p>

      {error && <p className="text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={loading || (!isEdit && !productId)}
        className="rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-foreground shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/30 active:translate-y-0 active:opacity-90 disabled:opacity-60"
      >
        {loading ? "Guardando..." : isEdit ? "Guardar cambios" : "Marcar como abierto"}
      </button>

      {isEdit && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger-soft py-3 text-sm font-medium text-danger disabled:opacity-60"
        >
          <TrashIcon className="h-4 w-4" />
          {deleting ? "Guardando..." : "Marcar como terminado"}
        </button>
      )}
    </form>
  );
}
