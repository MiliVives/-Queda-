// Requiere sharp (no es una dependencia del proyecto, instalar puntualmente):
//   npm install --no-save sharp && node scripts/generate-icons.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "public", "icons");
mkdirSync(outDir, { recursive: true });

const base = path.join(root, "scripts", "icon-source.svg");
const maskable = path.join(root, "scripts", "icon-maskable-source.svg");

const targets = [
  { src: base, size: 192, name: "icon-192.png" },
  { src: base, size: 512, name: "icon-512.png" },
  { src: base, size: 180, name: "apple-touch-icon.png" },
  { src: base, size: 32, name: "favicon-32.png" },
  { src: base, size: 16, name: "favicon-16.png" },
  { src: maskable, size: 192, name: "icon-maskable-192.png" },
  { src: maskable, size: 512, name: "icon-maskable-512.png" },
];

for (const t of targets) {
  await sharp(t.src).resize(t.size, t.size).png().toFile(path.join(outDir, t.name));
  console.log("generated", t.name);
}
