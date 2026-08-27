import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/logout-button";

export default async function PerfilPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("nombre, email").eq("id", user.id).single();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="display-serif text-2xl font-semibold text-ink">Perfil</h1>
        <p className="text-sm text-ink-muted">Tu cuenta y preferencias.</p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">Nombre</p>
        <p className="mt-0.5 display-serif text-lg text-ink">{profile?.nombre}</p>
        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-ink-muted">Email</p>
        <p className="mt-0.5 text-sm text-ink">{profile?.email}</p>
      </div>

      <div className="flex flex-col gap-3">
        <Link
          href={`/despensas/${id}/categorias`}
          className="rounded-xl border border-border bg-surface px-4 py-3 text-center text-sm font-medium text-ink"
        >
          Categorías
        </Link>
        <Link
          href="/despensas"
          className="rounded-xl border border-border bg-surface px-4 py-3 text-center text-sm font-medium text-ink"
        >
          Cambiar de despensa
        </Link>
        <LogoutButton full />
      </div>
    </div>
  );
}
