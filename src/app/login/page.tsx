"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/theme-toggle";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);

    if (error) {
      setError("Email o contraseña incorrectos.");
      return;
    }

    router.push(next && next.startsWith("/") ? next : "/despensas");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden md:bg-gradient-to-b md:from-page md:to-surface-muted">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 hidden h-72 w-72 rounded-full bg-accent-soft opacity-60 blur-3xl md:block"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/3 -left-32 hidden h-80 w-80 rounded-full bg-brand-soft opacity-50 blur-3xl md:block"
      />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 md:px-10 md:py-6">
        <Link href="/" className="display-serif text-xl italic text-brand md:text-2xl">
          ¿Queda?
        </Link>
        <ThemeToggle />
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 pb-12 md:max-w-md md:py-12">
        <div className="md:rounded-3xl md:border md:border-border md:bg-surface md:p-10 md:shadow-xl md:shadow-black/[0.04]">
          <h1 className="display-serif text-2xl text-ink md:text-3xl">Bienvenido de nuevo</h1>
          <p className="mb-8 text-sm text-ink-muted md:text-base">Iniciá sesión para ver tus despensas.</p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-sm font-medium text-ink">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent md:bg-page"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-ink">
              Contraseña
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-xl border border-border bg-surface px-3 py-2.5 text-base text-ink outline-none focus:border-accent focus:ring-1 focus:ring-accent md:bg-page"
              />
            </label>

            {error && <p className="text-sm text-danger">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground shadow-lg shadow-accent/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/30 active:translate-y-0 active:opacity-90 disabled:opacity-60"
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            ¿No tenés cuenta?{" "}
            <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : "/signup"} className="font-medium text-brand">
              Creá una
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
