"use client";

import { useState } from "react";
import Link from "next/link";
import { ProductList } from "@/components/product-list";
import { OpenedList } from "@/components/opened-list";
import { PlusIcon } from "@/components/icons";
import type { Unit } from "@/lib/units";
import type { Location } from "@/lib/location";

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
type OpenedRow = {
  id: string;
  product_id: string;
  fecha_apertura: string;
  ubicacion: Location;
  fecha_vencimiento_estimada: string | null;
};

export function StockTabs({
  pantryId,
  products,
  categories,
  opened,
}: {
  pantryId: string;
  products: Product[];
  categories: Category[];
  opened: OpenedRow[];
}) {
  const [tab, setTab] = useState<"stock" | "abiertos">("stock");

  return (
    <div className="flex flex-col gap-4">
      <div className="inline-flex w-fit rounded-full border border-border bg-surface p-1">
        <button
          onClick={() => setTab("stock")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            tab === "stock" ? "bg-brand text-brand-foreground" : "text-ink-muted"
          }`}
        >
          Stock ({products.length})
        </button>
        <button
          onClick={() => setTab("abiertos")}
          className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
            tab === "abiertos" ? "bg-brand text-brand-foreground" : "text-ink-muted"
          }`}
        >
          Abiertos ({opened.length})
        </button>
      </div>

      <div className={tab === "stock" ? "block" : "hidden"}>
        <ProductList pantryId={pantryId} initialProducts={products} categories={categories} />
      </div>
      <div className={tab === "abiertos" ? "block" : "hidden"}>
        <OpenedList pantryId={pantryId} initialOpened={opened} products={products} categories={categories} />
      </div>

      <Link
        href={tab === "stock" ? `/despensas/${pantryId}/nuevo` : `/despensas/${pantryId}/abiertos/nuevo`}
        aria-label={tab === "stock" ? "Agregar producto" : "Marcar como abierto"}
        className="fixed right-5 bottom-24 z-10 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/30 md:right-8 md:bottom-8"
      >
        <PlusIcon className="h-6 w-6" />
      </Link>
    </div>
  );
}
