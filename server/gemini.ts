// Gemini is called only from Node. The browser never receives the API key.
export async function askGemini(prompt: string, photos: unknown[] = []) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  if (!key) throw new Error("Gemini is not configured. See START_AICI.md.");
  if (!/^[\w.-]+$/.test(model)) throw new Error("Invalid Gemini model.");
  const parts: object[] = [{ text: prompt }];
  for (const photo of photos) {
    const match =
      typeof photo === "string" && photo.length < 1100000
        ? photo.match(
            /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/,
          )
        : null;
    if (!match) throw new Error("Invalid photo.");
    parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
  }
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      model +
      ":generateContent",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 1800,
        },
      }),
      signal: AbortSignal.timeout(60000),
    },
  );
  if (!response.ok)
    throw new Error(
      "Gemini request failed (" +
        response.status +
        "). Check model, key, and quota.",
    );
  const body = await response.json();
  const text = body.candidates?.[0]?.content?.parts
    ?.filter((p: { thought?: boolean }) => !p.thought)
    .map((p: { text?: string }) => p.text || "")
    .join("");
  if (!text) throw new Error("Gemini returned no result.");
  return JSON.parse(text);
}
