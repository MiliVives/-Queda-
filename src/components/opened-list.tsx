"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { iconForCategory } from "@/lib/category-icons";
import { emojiForLocation, labelForLocation, type Location } from "@/lib/location";
import { freshnessStatus, daysBetweenISO, todayISO } from "@/lib/expiration";

type OpenedRow = {
  id: string;
  product_id: string;
  fecha_apertura: string;
  ubicacion: Location;
  fecha_vencimiento_estimada: string | null;
};

type ProductLite = { id: string; nombre: string; category_id: string | null };
type Category = { id: string; nombre: string };

export function OpenedList({
  pantryId,
  initialOpened,
  products,
  categories,
}: {
  pantryId: string;
  initialOpened: OpenedRow[];
  products: ProductLite[];
  categories: Category[];
}) {
  const [opened, setOpened] = useState(initialOpened);
  const productIds = useMemo(() => new Set(products.map((p) => p.id)), [products]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`opened-${pantryId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "opened_products" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const row = payload.new as OpenedRow;
          if (!productIds.has(row.product_id)) return;
          setOpened((prev) => (prev.some((o) => o.id === row.id) ? prev : [...prev, row]));
        } else if (payload.eventType === "UPDATE") {
          const row = payload.new as OpenedRow;
          if (!productIds.has(row.product_id)) return;
          setOpened((prev) => prev.map((o) => (o.id === row.id ? row : o)));
        } else if (payload.eventType === "DELETE") {
          const row = payload.old as { id: string };
          setOpened((prev) => prev.filter((o) => o.id !== row.id));
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pantryId]);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const groups = useMemo(() => {
    const map = new Map<Location, OpenedRow[]>();
    for (const o of opened) {
      if (!map.has(o.ubicacion)) map.set(o.ubicacion, []);
      map.get(o.ubicacion)!.push(o);
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        const an = productById.get(a.product_id)?.nombre ?? "";
        const bn = productById.get(b.product_id)?.nombre ?? "";
        return an.localeCompare(bn);
      });
    }
    return (["heladera", "alacena"] as Location[]).filter((loc) => map.has(loc)).map((loc) => ({ loc, items: map.get(loc)! }));
  }, [opened, productById]);

  if (opened.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center">
        <p className="display-serif text-lg text-ink">Nada abierto por ahora</p>
        <p className="mx-auto mt-1 max-w-xs text-sm text-ink-muted">
          Cuando abras un producto, marcalo acá para seguirle la fecha de vencimiento.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <div key={group.loc} className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2 px-1">
            <span className="h-4 w-1 rounded-full bg-brand" />
            <h2 className="text-sm font-semibold text-ink">
              {emojiForLocation(group.loc)} {labelForLocation(group.loc)}
            </h2>
            <span className="text-xs text-ink-muted">{group.items.length} artículos</span>
          </div>

          <div className="flex flex-col gap-2">
            {group.items.map((o) => {
              const product = productById.get(o.product_id);
              const status = freshnessStatus(o.fecha_vencimiento_estimada);
              const daysOpen = daysBetweenISO(o.fecha_apertura, todayISO());

              return (
                <Link
                  key={o.id}
                  href={`/despensas/${pantryId}/abiertos/${o.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm shadow-black/[0.02] transition hover:shadow-md hover:shadow-black/[0.04]"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-muted text-xl ring-1 ring-inset ring-border">
                    {iconForCategory(categoryById.get(product?.category_id ?? "")?.nombre)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{product?.nombre ?? "Producto"}</p>
                    <p className="text-xs text-ink-muted">
                      Abierto {daysOpen <= 0 ? "hoy" : `hace ${daysOpen} día${daysOpen === 1 ? "" : "s"}`}
                    </p>
                  </div>
                  {status === "vencido" && (
                    <span className="shrink-0 rounded-full bg-danger-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-danger">
                      Venció
                    </span>
                  )}
                  {status === "consumir_pronto" && (
                    <span className="shrink-0 rounded-full bg-warning-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-warning">
                      Consumir pronto
                    </span>
                  )}
                  {status === "ok" && (
                    <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-success">
                      OK
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
