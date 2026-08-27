import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallAppButton } from "@/components/install-app-button";
import { BoltIcon, UsersIcon } from "@/components/icons";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/despensas");
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-gradient-to-b from-page to-surface-muted">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-accent-soft opacity-60 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/3 -left-32 h-80 w-80 rounded-full bg-brand-soft opacity-50 blur-3xl"
      />

      <div className="relative z-10 flex flex-1 flex-col">
        <header className="flex items-center justify-between px-6 py-5 md:px-10 md:py-6">
          <p className="display-serif text-xl italic text-brand md:text-2xl">¿Queda?</p>
          <div className="flex items-center gap-2">
            <InstallAppButton />
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-6 pb-10 md:max-w-2xl md:justify-center md:px-6 md:pb-24">
          <div className="flex flex-1 flex-col justify-center gap-8 py-10 md:flex-none md:gap-6 md:py-0 md:text-center">
            <h1 className="display-serif text-4xl leading-[1.15] text-ink md:text-6xl">
              Nunca más te preguntes{" "}
              <span className="inline-block -rotate-1 rounded-md bg-accent-soft px-2 py-0.5 italic text-accent">
                &ldquo;¿queda?&rdquo;
              </span>
            </h1>
            <p className="text-base text-ink-muted md:mx-auto md:max-w-lg md:text-lg">
              Una forma simple y cálida de controlar tu despensa y compartirla con tu familia.
            </p>

            <div className="flex flex-col gap-4 md:mt-4 md:grid md:grid-cols-2 md:gap-5 md:text-left">
              <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.03] transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/[0.06]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent ring-1 ring-inset ring-accent/10">
                  <BoltIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium text-ink">Carga instantánea</p>
                  <p className="text-sm text-ink-muted">Sumá productos en segundos y mantené tu despensa al día.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm shadow-black/[0.03] transition duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/[0.06]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand ring-1 ring-inset ring-brand/10">
                  <UsersIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium text-ink">Sincronizado en familia</p>
                  <p className="text-sm text-ink-muted">Todos ven lo mismo al instante. Se acabó comprar de más.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-4 pb-4 md:mt-10 md:pb-0">
            <Link
              href="/signup"
              className="w-full rounded-2xl bg-accent py-3.5 text-center text-base font-semibold text-accent-foreground shadow-lg shadow-accent/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/30 active:translate-y-0 active:opacity-90 md:w-auto md:px-14 md:py-4"
            >
              Crear mi despensa
            </Link>
            <Link href="/login" className="text-sm font-medium text-brand">
              Ya tengo cuenta — Iniciar sesión
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
