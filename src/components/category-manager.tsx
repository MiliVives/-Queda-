"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iconForCategory } from "@/lib/category-icons";
import { PlusIcon, TrashIcon } from "@/components/icons";

type Category = { id: string; nombre: string; es_predefinida: boolean };

export function CategoryManager({ pantryId, categories }: { pantryId: string; categories: Category[] }) {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) return;

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("categories")
      .insert({ nombre: nombre.trim(), pantry_id: pantryId, es_predefinida: false });

    setLoading(false);

    if (error) {
      setError("No se pudo crear la categoría (¿ya existe una con ese nombre?).");
      return;
    }

    setNombre("");
    router.refresh();
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.from("categories").delete().eq("id", id);

    setDeletingId(null);

    if (error) {
      setError("No se pudo borrar. Si tiene productos asociados, primero recategorizalos.");
      return;
    }

    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          placeholder="Nueva categoría"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          className="flex-1 rounded-xl border border-border bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-60"
        >
          <PlusIcon className="h-4 w-4" />
          Agregar
        </button>
      </form>

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="flex flex-col gap-2">
        {categories.map((c) => (
          <div key={c.id} className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3">
            <span className="flex items-center gap-2 text-ink">
              <span>{iconForCategory(c.nombre)}</span>
              {c.nombre}
            </span>
            {c.es_predefinida ? (
              <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Predefinida
              </span>
            ) : (
              <button
                onClick={() => handleDelete(c.id)}
                disabled={deletingId === c.id}
                aria-label={`Borrar ${c.nombre}`}
                className="flex h-8 w-8 items-center justify-center rounded-full text-danger disabled:opacity-60"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
