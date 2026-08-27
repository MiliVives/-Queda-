const DEFAULT_DAYS = 7;

export type CategoryDuration = { category_id: string | null; dias_duracion: number };

export function inferDurationDays(categoryId: string | null, durations: CategoryDuration[]): number {
  const match = durations.find((d) => d.category_id === categoryId);
  return match?.dias_duracion ?? DEFAULT_DAYS;
}

// Fechas como "YYYY-MM-DD"; se evita Date() directo para no correr el día por huso horario.
export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  const y2 = date.getFullYear();
  const m2 = String(date.getMonth() + 1).padStart(2, "0");
  const d2 = String(date.getDate()).padStart(2, "0");
  return `${y2}-${m2}-${d2}`;
}

// Diferencia en días de calendario (b - a), sin efectos de huso horario.
export function daysBetweenISO(aISO: string, bISO: string): number {
  const [ay, am, ad] = aISO.split("-").map(Number);
  const [by, bm, bd] = bISO.split("-").map(Number);
  const a = Date.UTC(ay, am - 1, ad);
  const b = Date.UTC(by, bm - 1, bd);
  return Math.round((b - a) / 86_400_000);
}

export type FreshnessStatus = "vencido" | "consumir_pronto" | "ok" | "sin_estimacion";

export function freshnessStatus(fechaVencimiento: string | null): FreshnessStatus {
  if (!fechaVencimiento) return "sin_estimacion";
  const diff = daysBetweenISO(todayISO(), fechaVencimiento);
  if (diff < 0) return "vencido";
  if (diff <= 2) return "consumir_pronto";
  return "ok";
}
