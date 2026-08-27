"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton({ full }: { full?: boolean }) {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (full) {
    return (
      <button
        onClick={handleLogout}
        className="rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
      >
        Cerrar sesión
      </button>
    );
  }

  return (
    <button onClick={handleLogout} className="text-sm font-medium text-ink-muted active:text-ink">
      Salir
    </button>
  );
}
