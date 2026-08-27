export type Location = "heladera" | "alacena";

export const LOCATIONS: { value: Location; label: string; emoji: string }[] = [
  { value: "heladera", label: "Heladera", emoji: "🧊" },
  { value: "alacena", label: "Alacena", emoji: "🗄️" },
];

export function emojiForLocation(location: Location): string {
  return LOCATIONS.find((l) => l.value === location)?.emoji ?? "📦";
}

export function labelForLocation(location: Location): string {
  return LOCATIONS.find((l) => l.value === location)?.label ?? location;
}
