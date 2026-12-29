// Tesseract runs in a browser Web Worker: no tokens or network image upload.
import { createWorker, OEM, PSM } from "tesseract.js";
export async function readLabelPhotos(
  files: File[],
  progress: (message: string) => void,
) {
  if (!files.length || files.length > 5)
    throw new Error("Choose 1 to 5 photos.");
  if (
    files.some(
      (f) =>
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 15 * 1024 * 1024,
    )
  )
    throw new Error("Invalid photo.");
  const base = new URL("/ocr/", location.origin).href;
  let index = 1;
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: base + "worker.min.js",
    corePath: base,
    langPath: base,
    workerBlobURL: false,
    logger: (e) => {
      if (e.status === "recognizing text")
        progress(
          "Reading photo " +
            index +
            "/" +
            files.length +
            " · " +
            Math.round(e.progress * 100) +
            "%",
        );
    },
  });
  const texts: string[] = [];
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
    for (const file of files) {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, 2600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const { data } = await worker.recognize(canvas);
      // Preserve the text as a draft. Do not invent missing ingredients.
      texts.push(
        data.text
          .trim()
          .replace(/^.*?ingredients?\s*[:\-]/is, "")
          .split(/\b(?:directions|warnings|caution|how to use)\s*:/i)[0]
          .replace(/\n+/g, " ")
          .trim(),
      );
      index++;
    }
    return texts.filter(Boolean).join(" ");
  } finally {
    await worker.terminate();
  }
}
