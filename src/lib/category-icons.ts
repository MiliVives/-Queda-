const ICONS: Record<string, string> = {
  "Lácteos": "🥛",
  "Harinas y cereales": "🌾",
  "Enlatados": "🥫",
  "Limpieza": "🧽",
  "Condimentos": "🧂",
  "Bebidas": "🥤",
};

export function iconForCategory(nombre: string | null | undefined): string {
  if (!nombre) return "📦";
  return ICONS[nombre] ?? "🧺";
}
