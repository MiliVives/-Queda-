"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { WaveDecoration } from "@/components/wave-decoration";
import { ShareIcon, CopyIcon } from "@/components/icons";

export function InviteBanner({ pantryId, pantryName }: { pantryId: string; pantryName: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleInvite() {
    setLoading(true);
    setError(null);
    setCopied(false);

    const supabase = createClient();
    const { data, error } = await supabase.rpc("create_invitation", { p_pantry_id: pantryId });

    setLoading(false);

    if (error || !data || data.length === 0) {
      setError("No se pudo generar el link. Solo el dueño puede invitar.");
      return;
    }

    const { token } = data[0];
    const url = `${window.location.origin}/invite/${token}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: `Unite a "${pantryName}" en ¿Queda?`, url });
        return;
      } catch {
        // el usuario canceló el share sheet, seguimos al fallback de copiar
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setError(url);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-3xl bg-brand px-5 py-4 text-brand-foreground">
      <WaveDecoration className="text-brand-foreground" />
      <div className="relative flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">Invitar a la familia</p>
          <p className="text-sm opacity-80">Compartí el acceso a esta despensa.</p>
        </div>
        <button
          onClick={handleInvite}
          disabled={loading}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-foreground px-3.5 py-2 text-sm font-semibold text-brand disabled:opacity-60"
        >
          {copied ? (
            <>
              <CopyIcon className="h-4 w-4" />
              ¡Copiado!
            </>
          ) : (
            <>
              <ShareIcon className="h-4 w-4" />
              {loading ? "Generando..." : "Compartir"}
            </>
          )}
        </button>
      </div>

      {error && <p className="relative break-all text-xs opacity-90">{error}</p>}
    </div>
  );
}
