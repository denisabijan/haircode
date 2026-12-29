// Configuration runs on your own computer. Never paste secrets into chat or GitHub.
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import dotenv from "dotenv";
let current = {};
try {
  current = dotenv.parse(await readFile(".env.example"));
} catch {}
try {
  current = { ...current, ...dotenv.parse(await readFile(".env.local")) };
} catch {}
let muted = false;
const output = new Writable({
  write(chunk, _encoding, callback) {
    if (!muted) process.stdout.write(chunk);
    callback();
  },
});
const rl = createInterface({
  input: process.stdin,
  output,
  terminal: Boolean(process.stdin.isTTY),
});
async function ask(label, old = "", secret = false) {
  if (secret) {
    process.stdout.write(
      label + (old ? " (Enter keeps existing key)" : "") + ": ",
    );
    muted = true;
    try {
      return (await rl.question("")).trim() || old;
    } finally {
      muted = false;
      process.stdout.write("\n");
    }
  }
  return (
    (await rl.question(label + (old ? " [" + old + "]" : "") + ": ")).trim() ||
    old
  );
}
try {
  console.log("\nHairCode — configure your services locally");
  const values = { ...current };
  if (process.argv.includes("--firebase")) {
    console.log("Configure your Firebase Web app (see README.md).");
    for (const [key, label] of [
      ["VITE_FIREBASE_API_KEY", "Firebase apiKey (public web config)"],
      ["VITE_FIREBASE_AUTH_DOMAIN", "Firebase authDomain"],
      ["VITE_FIREBASE_PROJECT_ID", "Firebase projectId"],
      ["VITE_FIREBASE_APP_ID", "Firebase appId"],
    ]) {
      values[key] = await ask(label, current[key] || "");
      if (!values[key] || !/^[a-zA-Z0-9._:-]+$/.test(values[key]))
        throw new Error("Missing or invalid " + label + ". Nothing was written.");
    }
  } else console.log(values.VITE_FIREBASE_PROJECT_ID ? "Firebase already configured: " + values.VITE_FIREBASE_PROJECT_ID : "No Firebase project configured. Run npm run setup -- --firebase to enable accounts.");
  values.FIREBASE_PROJECT_ID = values.VITE_FIREBASE_PROJECT_ID;
  console.log("\nGemini API key: https://aistudio.google.com/apikey (your own key)");
  console.log(
    "Do not enable billing unless you choose to. Input is hidden in an interactive terminal.",
  );
  values.GEMINI_API_KEY = await ask(
    "Gemini API key",
    current.GEMINI_API_KEY || "",
    true,
  );
  if (values.GEMINI_API_KEY && !/^[a-zA-Z0-9_.-]+$/.test(values.GEMINI_API_KEY))
    throw new Error("Invalid Gemini key format. Nothing was written.");
  values.GEMINI_MODEL = current.GEMINI_MODEL || "gemini-3.8-flash";
  if (values.GEMINI_API_KEY) {
    try {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
        {
          headers: { "x-goog-api-key": values.GEMINI_API_KEY },
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!response.ok) throw new Error("HTTP " + response.status);
      const result = await response.json();
      const names = (result.models || [])
        .filter((m) =>
          m.supportedGenerationMethods?.includes("generateContent"),
        )
        .map((m) => m.name.replace(/^models\//, ""));
      const flash = names.filter((name) =>
        /^gemini-[\d.]+-flash(?:-lite)?$/.test(name),
      );
      const suitable = names.filter((name) =>
        /^gemini-/.test(name) && !/pro|image|audio|tts|live|embedding|robot|preview|experimental/.test(name)
      );
      const candidates = [...new Set([
        current.GEMINI_MODEL, "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-2.5-flash", ...flash, ...suitable,
      ].filter((name) => names.includes(name)))].slice(0, 3);
      if (!candidates.length) throw new Error("No suitable model returned; set GEMINI_MODEL manually.");
      values.GEMINI_MODEL = candidates[0];
      let verified = false;
      for (const model of candidates) {
        // One tiny, fictional request checks actual quota and JSON support. No personal data is sent.
        const check = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": values.GEMINI_API_KEY },
          body: JSON.stringify({ contents: [{ parts: [{ text: 'Return JSON {"ok":true} and nothing else.' }] }], generationConfig: { responseMimeType: "application/json", maxOutputTokens: 512 } }),
          signal: AbortSignal.timeout(30000),
        });
        if (check.ok) {
          const body = await check.json();
          const result = body.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text || "").join("");
          if (result && JSON.parse(result)?.ok === true) {
            values.GEMINI_MODEL = model;
            verified = true;
            console.log("Gemini live generation verified using " + model + ".");
            break;
          }
        } else {
          console.log(model + " returned HTTP " + check.status + ".");
          if (check.status === 401 || check.status === 403) break;
        }
      }
      if (!verified) console.log("Gemini key saved, but live generation was not verified. Check quota and model availability in AI Studio.");
    } catch (e) {
      console.log(
        "Gemini setup check was not verified (" +
          e.message +
          "). Your key will be saved locally; check access before using AI.",
      );
    }
  } else console.log("Gemini key skipped. AI remains disabled.");
  values.PRODUCT_API_CONTACT = values.PRODUCT_API_CONTACT || "local-portfolio";
  values.PORT = values.PORT || "3001";
  // JSON-quoted strings are compatible with dotenv; never print the secret values.
  const text =
    Object.entries(values)
      .map(([k, v]) => k + "=" + JSON.stringify(v))
      .join("\n") + "\n";
  await writeFile(".env.local", text, { mode: 0o600 });
  console.log(
    "\nSaved .env.local (ignored by Git). Restart npm run dev. Sign up in HairCode, save a profile, and generate an AI report.",
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rl.close();
}
