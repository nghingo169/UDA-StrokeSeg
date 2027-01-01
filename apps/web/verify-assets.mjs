import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./src/", import.meta.url));
const required = [
  "features/auth/research-adc.png",
  "features/auth/research-dwi.png",
  "features/landing/fonts/be-vietnam-pro-400-latin-ext.woff2",
  "features/landing/fonts/be-vietnam-pro-400-latin.woff2",
  "features/landing/fonts/be-vietnam-pro-500-latin-ext.woff2",
  "features/landing/fonts/be-vietnam-pro-500-latin.woff2",
  "features/landing/fonts/be-vietnam-pro-600-latin-ext.woff2",
  "features/landing/fonts/be-vietnam-pro-600-latin.woff2",
  "features/landing/mri-spotlight.png",
  "styles/fonts/ibm-plex-mono-400-latin-ext.woff2",
  "styles/fonts/ibm-plex-mono-400-latin.woff2",
  "features/landing/fonts/be-vietnam-pro-vietnamese-400-normal.woff2",
  "features/landing/fonts/be-vietnam-pro-vietnamese-500-normal.woff2",
  "features/landing/fonts/be-vietnam-pro-vietnamese-600-normal.woff2"
];
const files = readdirSync(root, { recursive: true, encoding: "utf8" })
  .map(file => file.replaceAll("\\", "/"))
  .filter(file => /\.(png|woff2)$/i.test(file));

for (const file of new Set([...required, ...files])) {
  const bytes = readFileSync(join(root, file));
  const png = file.toLowerCase().endsWith(".png");
  const magic = png ? "89504e470d0a1a0a" : "774f4632";
  if (bytes.length < 48 || bytes.subarray(0, magic.length / 2).toString("hex") !== magic ||
      (!png && bytes.readUInt32BE(8) !== bytes.length) ||
      (png && bytes.subarray(-8).toString("hex") !== "49454e44ae426082")) {
    throw new Error(`Invalid asset ${file}. Restore the actual binary instead of a Git LFS pointer.`);
  }
}
console.log("Web image and font checks passed.");
