import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/logout-button";
import { CreatePantryForm } from "@/components/create-pantry-form";

export default async function DespensasPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: memberships } = await supabase
    .from("pantry_members")
    .select("rol, pantries(id, nombre, created_at)")
    .eq("user_id", user.id)
    .eq("estado", "aceptado");

  const pantries = (memberships ?? [])
    .filter((m) => m.pantries)
    .map((m) => ({ ...m.pantries!, rol: m.rol }));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-5 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <Link href="/despensas" className="display-serif text-2xl italic text-accent leading-none">
            ¿Queda?
          </Link>
          <p className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink-muted">Mis despensas</p>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LogoutButton />
        </div>
      </header>

      <div className="flex flex-col gap-3">
        {pantries.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border bg-surface px-4 py-8 text-center text-sm text-ink-muted">
            Todavía no tenés ninguna despensa. Creá la primera.
          </p>
        )}

        {pantries.map((p) => (
          <Link
            key={p.id}
            href={`/despensas/${p.id}`}
            className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-4 shadow-sm shadow-black/[0.02] transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft display-serif text-lg text-brand">
                {p.nombre.charAt(0).toUpperCase()}
              </span>
              <span className="font-medium text-ink">{p.nombre}</span>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${
                p.rol === "dueño" ? "bg-accent-soft text-accent" : "bg-surface-muted text-ink-muted"
              }`}
            >
              {p.rol}
            </span>
          </Link>
        ))}

        <CreatePantryForm />
      </div>
    </main>
  );
}
