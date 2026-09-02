"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { iconForCategory } from "@/lib/category-icons";
import type { Unit } from "@/lib/units";
import { emojiForLocation, type Location } from "@/lib/location";
import { freshnessStatus } from "@/lib/expiration";
import { PlusIcon, MinusIcon, SearchIcon, XIcon, CheckIcon } from "@/components/icons";
import { VoiceInputButton } from "@/components/voice-input-button";

type Product = {
  id: string;
  nombre: string;
  cantidad: number;
  unidad: Unit;
  umbral_alerta: number | null;
  category_id: string | null;
  ubicacion: Location | null;
  fecha_vencimiento: string | null;
};

type Category = { id: string; nombre: string; es_predefinida: boolean };

const SIN_CATEGORIA = "__sin_categoria__";

function needsRestock(p: Product) {
  return p.cantidad <= 0 || (p.umbral_alerta != null && p.cantidad <= p.umbral_alerta);
}

// Para "unidad" el +/- instantáneo tiene sentido (contás de a uno). Para
// peso/volumen, un +/-1 fijo no sirve (¿1 kg de golpe?) — ahí se pide la
// cantidad exacta que se sumó o se consumió.
function isDiscreteUnit(unidad: Unit) {
  return unidad === "unidad";
}

export function ProductList({
  pantryId,
  initialProducts,
  categories,
  onlyAlerts = false,
}: {
  pantryId: string;
  initialProducts: Product[];
  categories: Category[];
  onlyAlerts?: boolean;
}) {
  const router = useRouter();
  const [allProducts, setProducts] = useState(initialProducts);
  const [filter, setFilter] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [adjusting, setAdjusting] = useState<{ id: string; sign: 1 | -1 } | null>(null);
  const [adjustValue, setAdjustValue] = useState("");

  const products = onlyAlerts ? allProducts.filter(needsRestock) : allProducts;

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`products-${pantryId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products", filter: `pantry_id=eq.${pantryId}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as Product;
            setProducts((prev) => (prev.some((p) => p.id === row.id) ? prev : [...prev, row]));
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as Product;
            setProducts((prev) => prev.map((p) => (p.id === row.id ? row : p)));
          } else if (payload.eventType === "DELETE") {
            const row = payload.old as { id: string };
            setProducts((prev) => prev.filter((p) => p.id !== row.id));
          }
          router.refresh();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pantryId]);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const usedCategoryIds = useMemo(() => {
    const ids = new Set(products.map((p) => p.category_id ?? SIN_CATEGORIA));
    return categories.filter((c) => ids.has(c.id)).map((c) => c.id);
  }, [products, categories]);

  const hasUncategorized = products.some((p) => !p.category_id);

  const searchTerm = search.trim().toLowerCase();
  const filtered = products.filter((p) => {
    const matchesCategory = filter ? (p.category_id ?? SIN_CATEGORIA) === filter : true;
    const matchesSearch = searchTerm ? p.nombre.toLowerCase().includes(searchTerm) : true;
    return matchesCategory && matchesSearch;
  });

  const groups = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const p of filtered) {
      const key = p.category_id ?? SIN_CATEGORIA;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(p);
    }
    for (const list of map.values()) list.sort((a, b) => a.nombre.localeCompare(b.nombre));

    const orderedKeys = [...usedCategoryIds, ...(hasUncategorized ? [SIN_CATEGORIA] : [])].filter((k) =>
      map.has(k),
    );
    return orderedKeys.map((key) => ({
      key,
      nombre: key === SIN_CATEGORIA ? "Sin categoría" : (categoryById.get(key)?.nombre ?? "Sin categoría"),
      items: map.get(key)!,
    }));
  }, [filtered, usedCategoryIds, hasUncategorized, categoryById]);

  async function adjustCantidad(product: Product, delta: number) {
    // actualización optimista para que se sienta instantáneo
    const optimistic = Math.max(0, Math.round((product.cantidad + delta) * 100) / 100);
    setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, cantidad: optimistic } : p)));

    // el cálculo real ocurre en la base (atómico), así no se pierden
    // incrementos si otro miembro toca el mismo producto al mismo tiempo
    const supabase = createClient();
    const { data } = await supabase.rpc("adjust_product_quantity", {
      p_product_id: product.id,
      p_delta: delta,
    });

    if (data != null) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, cantidad: data } : p)));
    }
  }

  function startAdjust(product: Product, sign: 1 | -1) {
    setAdjusting({ id: product.id, sign });
    setAdjustValue("");
  }

  function cancelAdjust() {
    setAdjusting(null);
    setAdjustValue("");
  }

  function confirmAdjust(product: Product) {
    const amount = Number(adjustValue);
    if (!adjustValue || Number.isNaN(amount) || amount <= 0 || !adjusting) {
      cancelAdjust();
      return;
    }
    adjustCantidad(product, adjusting.sign * amount);
    cancelAdjust();
  }

  if (products.length === 0) {
    if (onlyAlerts) {
      return (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
          <p className="display-serif text-lg text-ink">Nada por reponer 🎉</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">
            Todo tu stock está por encima del umbral que definiste.
          </p>
        </div>
      );
    }
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
        <p className="display-serif text-lg text-ink">Todavía no hay productos cargados</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">
          Tocá el botón + para agregar el primero.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar en la despensa..."
          className="w-full rounded-full border border-border bg-surface py-3 pr-10 pl-11 text-sm text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
        />
        {search ? (
          <button
            onClick={() => setSearch("")}
            aria-label="Limpiar búsqueda"
            className="absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-muted"
          >
            <XIcon className="h-4 w-4" />
          </button>
        ) : (
          <VoiceInputButton
            onResult={(text) => setSearch(text)}
            className="absolute top-1/2 right-2.5 h-7 w-7 -translate-y-1/2"
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter(null)}
          className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${
            filter === null ? "bg-brand text-brand-foreground" : "border border-border bg-surface text-ink-muted"
          }`}
        >
          Todo
        </button>
        {usedCategoryIds.map((id) => {
          const c = categoryById.get(id)!;
          return (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition ${
                filter === id ? "bg-brand text-brand-foreground" : "border border-border bg-surface text-ink-muted"
              }`}
            >
              <span>{iconForCategory(c.nombre)}</span>
              {c.nombre}
            </button>
          );
        })}
        {hasUncategorized && (
          <button
            onClick={() => setFilter(SIN_CATEGORIA)}
            className={`rounded-full px-3.5 py-2 text-sm font-medium transition ${
              filter === SIN_CATEGORIA ? "bg-brand text-brand-foreground" : "border border-border bg-surface text-ink-muted"
            }`}
          >
            Sin categoría
          </button>
        )}
      </div>

      {filtered.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border bg-surface px-6 py-8 text-center text-sm text-ink-muted">
          Ningún producto coincide con la búsqueda.
        </p>
      )}

      {groups.map((group) => (
        <div key={group.key} className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="h-4 w-1 rounded-full bg-brand" />
            <h2 className="text-sm font-semibold text-ink">{group.nombre}</h2>
            <span className="text-xs text-ink-muted">{group.items.length} artículos</span>
          </div>

          <div className="flex flex-col gap-2">
            {group.items.map((p) => {
              const empty = p.cantidad <= 0;
              const low = p.umbral_alerta != null && p.cantidad <= p.umbral_alerta;
              const expiry = freshnessStatus(p.fecha_vencimiento);
              const discrete = isDiscreteUnit(p.unidad);
              const isAdjusting = adjusting?.id === p.id;

              let badge: { text: string; className: string } | null = null;
              if (empty) {
                badge = { text: "Sin stock", className: "bg-danger-soft text-danger" };
              } else if (expiry === "vencido") {
                badge = { text: "Venció", className: "bg-danger-soft text-danger" };
              } else if (low) {
                badge = { text: "Queda poco", className: "bg-warning-soft text-warning" };
              } else if (expiry === "consumir_pronto") {
                badge = { text: "Vence pronto", className: "bg-warning-soft text-warning" };
              }

              return (
                <div
                  key={p.id}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm shadow-black/[0.02] transition hover:shadow-md hover:shadow-black/[0.04]"
                >
                  <Link
                    href={`/despensas/${pantryId}/productos/${p.id}`}
                    className="flex flex-1 items-center gap-3 min-w-0"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xl ring-1 ring-inset ring-border">
                      {iconForCategory(categoryById.get(p.category_id ?? "")?.nombre)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{p.nombre}</p>
                      {badge ? (
                        <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badge.className}`}>
                          {badge.text}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-muted">
                          {p.cantidad} {p.unidad}
                        </span>
                      )}
                      {p.ubicacion && <span className="ml-1 text-xs text-ink-muted">{emojiForLocation(p.ubicacion)}</span>}
                    </div>
                  </Link>

                  {discrete ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => adjustCantidad(p, -1)}
                        aria-label={`Restar ${p.nombre}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink-muted active:bg-surface-muted"
                      >
                        <MinusIcon className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => adjustCantidad(p, 1)}
                        aria-label={`Sumar ${p.nombre}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink-muted active:bg-surface-muted"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : isAdjusting ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="text-sm font-semibold text-ink-muted">{adjusting.sign === 1 ? "+" : "−"}</span>
                      <input
                        autoFocus
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="any"
                        placeholder="0"
                        value={adjustValue}
                        onChange={(e) => setAdjustValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            confirmAdjust(p);
                          } else if (e.key === "Escape") {
                            cancelAdjust();
                          }
                        }}
                        className="w-16 rounded-lg border border-border bg-page px-2 py-1.5 text-center text-sm text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                      />
                      <button
                        onClick={() => confirmAdjust(p)}
                        aria-label="Confirmar"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-brand-foreground"
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={cancelAdjust}
                        aria-label="Cancelar"
                        className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted"
                      >
                        <XIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        onClick={() => startAdjust(p, -1)}
                        aria-label={`Restar ${p.nombre}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink-muted active:bg-surface-muted"
                      >
                        <MinusIcon className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => startAdjust(p, 1)}
                        aria-label={`Sumar ${p.nombre}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-border text-ink-muted active:bg-surface-muted"
                      >
                        <PlusIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
