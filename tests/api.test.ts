import { test } from "node:test";
import assert from "node:assert/strict";
import { lookupProduct } from "../server/products";
import { askGemini } from "../server/gemini";
test("Open Beauty Facts normalizes product fields", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.match(
      url,
      /world.openbeautyfacts.org\/api\/v2\/product\/4006381333931/,
    );
    return new Response(
      JSON.stringify({
        status: 1,
        product: {
          product_name: "Example",
          brands: "Sample",
          ingredients_text: "Aqua",
        },
      }),
    );
  });
  const p = await lookupProduct("4006381333931");
  assert.equal(p.found, true);
  assert.equal(p.ingredients, "Aqua");
});
test("Open Beauty Facts 404 returns missing record, not fabricated data", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 404 }),
  );
  const p = await lookupProduct("4006381333931");
  assert.equal(p.found, false);
  assert.equal(p.ingredients, "");
});
test("Gemini request uses server header and reads JSON (mock)", async (t) => {
  const before = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-key";
  try {
    t.mock.method(
      globalThis,
      "fetch",
      async (url: string, options: RequestInit) => {
        assert.match(url, /generateContent$/);
        assert.equal(
          (options.headers as Record<string, string>)["x-goog-api-key"],
          "test-key",
        );
        assert.doesNotMatch(url, /test-key/);
        return new Response(
          JSON.stringify({
            candidates: [
              { content: { parts: [{ text: '{"summary":"Example"}' }] } },
            ],
          }),
        );
      },
    );
    assert.deepEqual(await askGemini("Test"), { summary: "Example" });
  } finally {
    if (before === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = before;
  }
});
