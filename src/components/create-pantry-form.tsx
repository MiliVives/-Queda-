"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PlusIcon } from "@/components/icons";

export function CreatePantryForm() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) return;

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.rpc("create_pantry", { p_nombre: nombre.trim() });

    setLoading(false);

    if (error) {
      setError("No se pudo crear la despensa.");
      return;
    }

    setNombre("");
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-4 text-sm font-medium text-ink-muted active:bg-surface-muted"
      >
        <PlusIcon className="h-4 w-4" />
        Nueva despensa
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 rounded-2xl border border-border bg-surface p-3">
      <input
        autoFocus
        type="text"
        placeholder="Ej: Casa de mis papás"
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        className="rounded-xl border border-border bg-page px-3 py-2.5 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
      />
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 rounded-xl bg-accent py-2.5 text-sm font-medium text-accent-foreground active:opacity-90 disabled:opacity-60"
        >
          {loading ? "Creando..." : "Crear"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-ink-muted"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}
