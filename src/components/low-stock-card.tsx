import Link from "next/link";
import { WaveDecoration } from "@/components/wave-decoration";
import { AlertIcon, ArrowRightIcon } from "@/components/icons";

export function LowStockCard({ pantryId, count }: { pantryId: string; count: number }) {
  if (count === 0) return null;

  return (
    <Link
      href={`/despensas/${pantryId}/lista`}
      className="group relative block overflow-hidden rounded-3xl bg-accent p-5 text-accent-foreground transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-accent/25"
    >
      <WaveDecoration className="text-accent-foreground" />

      <div className="relative flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-foreground/15">
          <AlertIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="inline-block rounded-full bg-accent-foreground/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide">
            Atención
          </span>
          <p className="display-serif mt-2 text-lg leading-snug font-semibold">
            {count} {count === 1 ? "producto necesita" : "productos necesitan"} reposición
          </p>
          <p className="mt-1 text-sm opacity-85">Revisá la lista antes de que se te acaben.</p>
        </div>
      </div>

      <div className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent-foreground px-4 py-2 text-sm font-semibold text-accent transition group-hover:gap-2.5">
        Ver lista
        <ArrowRightIcon className="h-3.5 w-3.5" />
      </div>
    </Link>
  );
}
