import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = [
  "index.html",
  readFileSync("dist/index.html", "utf8").match(/assets\/[^"]+\.css/)[0],
  "face.svg",
  "arena.png",
  "polygon.webp",
  "prologue-1.webp", "prologue-2.webp", "prologue-3.webp",
  "actors.png",
  "combat.png",
  "town.webp",
  "forest/bridge.webp", "forest/falls.webp", "forest/cedar.webp", "forest/atlas.webp",
  ...Array.from({ length: 12 }, (_, i) => "streets/" + i + ".webp"),
  "home.webp",
  "shop.webp",
  "hall.webp",
  "forge.webp",
  "sluice.webp",
  "barsunuki.webp",
  "people.webp",
  "genin-192.png",
  "genin-512.png",
  "app.webmanifest",
  "sw.js",
];
const hash = createHash("sha256");
for (const file of files) hash.update(readFileSync("dist/" + file));
const path = "dist/sw.js";
writeFileSync(
  path,
  readFileSync(path, "utf8").replace(
    "bobruto-0.1.0",
    "bobruto-" + hash.digest("hex").slice(0, 16),
  ),
);
