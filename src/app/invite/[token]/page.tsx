import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = `/invite/${token}`;
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12 text-center">
        <Link href="/" className="display-serif mb-6 block text-xl italic text-brand">
          ¿Queda?
        </Link>
        <h1 className="display-serif text-2xl text-ink">Te invitaron a una despensa</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Iniciá sesión o creá una cuenta para aceptar la invitación.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            href={`/signup?next=${encodeURIComponent(next)}`}
            className="rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-foreground"
          >
            Crear cuenta
          </Link>
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className="rounded-xl border border-border bg-surface py-3 text-sm font-medium text-ink"
          >
            Ya tengo cuenta — Iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  const { data: pantryId, error } = await supabase.rpc("accept_invitation", { p_token: token });

  if (error || !pantryId) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12 text-center">
        <Link href="/despensas" className="display-serif mb-6 block text-xl italic text-brand">
          ¿Queda?
        </Link>
        <h1 className="display-serif text-2xl text-ink">No pudimos aceptar la invitación</h1>
        <p className="mt-2 text-sm text-ink-muted">
          El link puede haber expirado o ya haber sido usado. Pedile al dueño de la despensa que te comparta uno nuevo.
        </p>
        <Link href="/despensas" className="mt-8 rounded-2xl bg-accent py-3.5 text-base font-semibold text-accent-foreground">
          Ir a mis despensas
        </Link>
      </main>
    );
  }

  redirect(`/despensas/${pantryId}`);
}
