/** Shrinks models with gltfpack (meshoptimizer). Run: npx tsx tools/pack_models.ts <folder with fighters, props and weapons> */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const from = process.argv[2], to = join(import.meta.dirname, "../client/assets");
const tool = join(import.meta.dirname, "../node_modules/.bin/gltfpack");
let before = 0, after = 0;
for (const folder of ["fighters", "props", "weapons"]) {
  mkdirSync(join(to, folder), { recursive: true });
  for (const file of readdirSync(join(from, folder)).filter((name) => name.endsWith(".glb"))) {
    const source = join(from, folder, file), target = join(to, folder, file);
    // -kv keeps the texture places, which hold each point's place at rest. Rounding those would break the paint.
    execFileSync(tool, ["-i", source, "-o", target, "-cc", "-kv", "-kn", "-km", "-noq"]);
    before += statSync(source).size;
    after += statSync(target).size;
  }
}
console.log(`${(before / 1e6).toFixed(1)} MB became ${(after / 1e6).toFixed(1)} MB`);
