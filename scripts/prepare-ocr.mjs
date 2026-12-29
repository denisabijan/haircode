import { mkdir, copyFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
// Copy the npm-installed OCR engine and language files; no CDN needed.
const require = createRequire(import.meta.url);
const worker = path.dirname(require.resolve("tesseract.js/package.json"));
const core = path.dirname(require.resolve("tesseract.js-core/package.json"));
const lang = path.dirname(
  require.resolve("@tesseract.js-data/eng/package.json"),
);
const output = "public/ocr";
await mkdir(output, { recursive: true });
await copyFile(
  path.join(worker, "dist/worker.min.js"),
  output + "/worker.min.js",
);
await copyFile(
  path.join(worker, "dist/worker.min.js.LICENSE.txt"),
  output + "/worker.min.js.LICENSE.txt",
);
for (const name of [
  "tesseract-core-lstm.wasm.js",
  "tesseract-core-simd-lstm.wasm.js",
  "tesseract-core-relaxedsimd-lstm.wasm.js",
]) {
  await copyFile(path.join(core, name), output + "/" + name);
}
await copyFile(path.join(core, "LICENSE"), output + "/core-LICENSE");
await copyFile(
  path.join(lang, "4.0.0_best_int/eng.traineddata.gz"),
  output + "/eng.traineddata.gz",
);
console.log("Local OCR files prepared.");
