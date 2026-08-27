"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { HomeIcon, ListIcon, ChartIcon, UserIcon } from "@/components/icons";

const TABS = [
  { key: "inicio", label: "Inicio", Icon: HomeIcon, href: (id: string) => `/despensas/${id}` },
  { key: "lista", label: "Lista", Icon: ListIcon, href: (id: string) => `/despensas/${id}/lista` },
  { key: "estadisticas", label: "Stats", Icon: ChartIcon, href: (id: string) => `/despensas/${id}/estadisticas` },
  { key: "perfil", label: "Perfil", Icon: UserIcon, href: (id: string) => `/despensas/${id}/perfil` },
];

export function AppShell({
  pantryId,
  pantryName,
  userInitial,
  children,
}: {
  pantryId: string;
  pantryName: string;
  userInitial: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  function isActive(href: string) {
    return pathname === href;
  }

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[240px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex md:flex-col md:gap-8 md:border-r md:border-border md:bg-surface md:px-5 md:py-6">
        <div>
          <Link href="/despensas" className="display-serif block text-2xl italic text-accent">
            ¿Queda?
          </Link>
          <Link
            href="/despensas"
            className="mt-2 block text-xs font-medium uppercase tracking-wide text-ink-muted hover:text-ink"
          >
            {pantryName}
          </Link>
        </div>

        <nav className="flex flex-col gap-1">
          {TABS.map(({ key, label, Icon, href }) => {
            const active = isActive(href(pantryId));
            return (
              <Link
                key={key}
                href={href(pantryId)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-brand text-brand-foreground" : "text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex items-center justify-between">
          <ThemeToggle />
          <Link
            href={`/despensas/${pantryId}/perfil`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft display-serif text-sm font-semibold text-accent"
          >
            {userInitial}
          </Link>
        </div>
      </aside>

      <div className="flex min-h-dvh flex-col">
        {/* Top header (mobile) */}
        <header className="flex items-center justify-between border-b border-border bg-surface px-5 py-4 md:hidden">
          <div>
            <Link href="/despensas" className="display-serif text-xl italic text-accent leading-none">
              ¿Queda?
            </Link>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wide text-ink-muted">{pantryName}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href={`/despensas/${pantryId}/perfil`}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft display-serif text-sm font-semibold text-accent"
            >
              {userInitial}
            </Link>
          </div>
        </header>

        <main className="flex-1 px-5 py-6 pb-28 md:pb-10">
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </main>

        {/* Bottom nav (mobile) */}
        <nav className="fixed inset-x-4 bottom-4 z-10 flex items-center justify-around rounded-2xl border border-border bg-surface px-2 py-2 shadow-lg shadow-black/5 md:hidden">
          {TABS.map(({ key, label, Icon, href }) => {
            const active = isActive(href(pantryId));
            return (
              <Link
                key={key}
                href={href(pantryId)}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px] font-medium transition ${
                  active ? "bg-brand text-brand-foreground" : "text-ink-muted"
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
