import { barcodeValid, type Product } from "../src/domain";
export async function lookupProduct(code: string): Promise<Product> {
  if (!barcodeValid(code))
    throw new Error(
      "Enter a valid EAN/UPC barcode, including the check digit.",
    );
  const host = "https://world.openbeautyfacts.org";
  const source = host + "/product/" + code;
  const response = await fetch(
    host +
      "/api/v2/product/" +
      code +
      "?fields=product_name,brands,ingredients_text",
    {
      headers: {
        "User-Agent":
          "HairCodeWeb/1.0 (" +
          (process.env.PRODUCT_API_CONTACT || "local portfolio") +
          ")",
      },
      signal: AbortSignal.timeout(15000),
    },
  );
  if (!response.ok && response.status !== 404)
    throw new Error(
      "Open Beauty Facts is unavailable. Try again or enter the label manually.",
    );
  const body = response.status === 404 ? {} : await response.json();
  const p = body.product || {};
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    found: body.status === 1,
    code,
    name: str(p.product_name),
    brand: str(p.brands),
    ingredients: str(p.ingredients_text),
    source,
  };
}
