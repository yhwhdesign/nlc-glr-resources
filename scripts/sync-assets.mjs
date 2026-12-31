// Copies the repo's assets/ folder into public/assets/ so the site publishes it, and writes
// public/assets/manifest.json listing the pictures (the admin cover picker reads it).
// Runs automatically before `npm run dev` and `npm run build`. Edit files in assets/, not public/assets/.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const src = "assets";
const dest = join("public", "assets");
const IMAGE = /\.(png|jpe?g|webp|gif|avif|svg)$/i;

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
const images = [];
if (existsSync(src)) {
  cpSync(src, dest, { recursive: true, filter: (p) => !p.split(sep).pop().startsWith(".") });
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      if (name.startsWith(".")) continue;
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (IMAGE.test(name)) images.push("/assets/" + relative(src, full).split(sep).join("/"));
    }
  };
  walk(src);
}
writeFileSync(join(dest, "manifest.json"), JSON.stringify({ images }, null, 2) + "\n");
console.log(`assets: ${images.length} picture(s) ready`);
