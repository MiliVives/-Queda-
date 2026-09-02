"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iconForCategory } from "@/lib/category-icons";
import { UNITS, type Unit } from "@/lib/units";
import { LOCATIONS, type Location } from "@/lib/location";
import { PlusIcon, TrashIcon, XIcon } from "@/components/icons";
import { VoiceInputButton } from "@/components/voice-input-button";

type CategoryOption = { id: string; nombre: string; es_predefinida: boolean };

type ExistingProduct = {
  id: string;
  nombre: string;
  category_id: string | null;
  cantidad: number;
  unidad: Unit;
  umbral_alerta: number | null;
  ubicacion: Location | null;
  fecha_vencimiento: string | null;
};

export function ProductForm({
  pantryId,
  categories: initialCategories,
  product,
}: {
  pantryId: string;
  categories: CategoryOption[];
  product?: ExistingProduct;
}) {
  const router = useRouter();
  const isEdit = Boolean(product);

  const [categories, setCategories] = useState(initialCategories);
  const [nombre, setNombre] = useState(product?.nombre ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(product?.category_id ?? null);
  const [cantidad, setCantidad] = useState(product?.cantidad ?? 1);
  const [unidad, setUnidad] = useState<Unit>(product?.unidad ?? "unidad");
  const [ubicacion, setUbicacion] = useState<Location | null>(product?.ubicacion ?? null);
  const [fechaVencimiento, setFechaVencimiento] = useState(product?.fecha_vencimiento ?? "");
  const [umbral, setUmbral] = useState(product?.umbral_alerta?.toString() ?? "");
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAddCategory() {
    const name = newCategoryName.trim();
    if (!name) {
      setAddingCategory(false);
      return;
    }

    const supabase = createClient();
    const { data, error } = await supabase
      .from("categories")
      .insert({ nombre: name, pantry_id: pantryId, es_predefinida: false })
      .select("id, nombre, es_predefinida")
      .single();

    if (error || !data) {
      setError("No se pudo crear la categoría.");
      return;
    }

    setCategories((prev) => [...prev, data]);
    setCategoryId(data.id);
    setNewCategoryName("");
    setAddingCategory(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) return;

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const payload = {
      nombre: nombre.trim(),
      category_id: categoryId,
      cantidad,
      unidad,
      ubicacion,
      fecha_vencimiento: fechaVencimiento || null,
      umbral_alerta: umbral.trim() === "" ? null : Number(umbral),
    };

    const { error } = isEdit
      ? await supabase.from("products").update(payload).eq("id", product!.id)
      : await supabase.from("products").insert({ ...payload, pantry_id: pantryId });

    setLoading(false);

    if (error) {
      setError("No se pudo guardar el producto.");
      return;
    }

    router.push(`/despensas/${pantryId}`);
    router.refresh();
  }

  async function handleDelete() {
    if (!product) return;
    setDeleting(true);
    const supabase = createClient();
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    setDeleting(false);

    if (error) {
      setError("No se pudo borrar el producto.");
      return;
    }

    router.push(`/despensas/${pantryId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Nombre del producto</span>
        <div className="relative">
          <input
            autoFocus
            required
            type="text"
            placeholder="Ej: Leche entera"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3 py-3 pr-12 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
          <VoiceInputButton
            onResult={(text) => setNombre(text)}
            className="absolute top-1/2 right-2.5 h-8 w-8 -translate-y-1/2"
          />
        </div>
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Categoría</span>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryId(c.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium transition ${
                categoryId === c.id
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-surface text-ink-muted"
              }`}
            >
              <span>{iconForCategory(c.nombre)}</span>
              {c.nombre}
            </button>
          ))}

          {addingCategory ? (
            <div className="flex items-center gap-1 rounded-full border border-border bg-surface pl-3 pr-1 py-1">
              <input
                autoFocus
                type="text"
                placeholder="Nueva categoría"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCategory();
                  }
                }}
                className="w-32 bg-transparent text-sm text-ink outline-none"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-brand-foreground"
              >
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingCategory(false);
                  setNewCategoryName("");
                }}
                className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAddingCategory(true)}
              className="flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-2 text-sm font-medium text-ink-muted"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              Nueva
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-4">
        <label className="flex flex-1 flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Cantidad</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCantidad((c) => Math.max(0, Math.round((c - 1) * 100) / 100))}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink"
            >
              −
            </button>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              value={cantidad}
              onChange={(e) => setCantidad(Number(e.target.value))}
              className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-center text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
            />
            <button
              type="button"
              onClick={() => setCantidad((c) => Math.round((c + 1) * 100) / 100)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-ink"
            >
              +
            </button>
          </div>
        </label>

        <div className="flex w-36 flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Unidad</span>
          <div className="grid grid-cols-3 gap-1.5">
            {UNITS.map((u) => (
              <button
                key={u.value}
                type="button"
                onClick={() => setUnidad(u.value)}
                className={`rounded-xl border py-2.5 text-sm font-medium transition ${
                  unidad === u.value
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-surface text-ink-muted"
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">Dónde se guarda</span>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setUbicacion(null)}
            className={`rounded-xl border py-2.5 text-sm font-medium transition ${
              ubicacion === null ? "border-brand bg-brand text-brand-foreground" : "border-border bg-surface text-ink-muted"
            }`}
          >
            Sin datos
          </button>
          {LOCATIONS.map((l) => (
            <button
              key={l.value}
              type="button"
              onClick={() => setUbicacion(l.value)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-sm font-medium transition ${
                ubicacion === l.value ? "border-brand bg-brand text-brand-foreground" : "border-border bg-surface text-ink-muted"
              }`}
            >
              <span>{l.emoji}</span>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Vence <span className="normal-case text-ink-muted/70">(la fecha del paquete, opcional)</span>
        </span>
        <input
          type="date"
          value={fechaVencimiento}
          onChange={(e) => setFechaVencimiento(e.target.value)}
          className="rounded-xl border border-border bg-surface px-3 py-3 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Avisar cuando queden menos de <span className="normal-case text-ink-muted/70">(opcional)</span>
        </span>
        <div className="relative">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            placeholder="Ej: 1"
            value={umbral}
            onChange={(e) => setUmbral(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface px-3 py-3 pr-16 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
          />
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm font-medium text-ink-muted">
            {unidad}
          </span>
        </div>
        <p className="text-xs text-ink-muted">
          Se compara con la misma unidad del producto ({unidad}) — si querés precisión de gramos, cargá el producto
          en gramos en vez de kilos.
        </p>
      </label>

      {error && <p className="text-sm text-danger">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-foreground transition active:opacity-90 disabled:opacity-60"
      >
        {loading ? "Guardando..." : isEdit ? "Guardar cambios" : "Guardar en despensa"}
      </button>

      {isEdit && (
        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting}
          className="flex items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger-soft py-3 text-sm font-medium text-danger disabled:opacity-60"
        >
          <TrashIcon className="h-4 w-4" />
          {deleting ? "Borrando..." : "Borrar producto"}
        </button>
      )}
    </form>
  );
}
