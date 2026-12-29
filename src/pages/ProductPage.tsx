import { useState } from "react";
import {
  ArrowRight,
  Barcode,
  Search,
  CheckCircle2,
  AlertTriangle,
  CircleHelp,
  BookmarkPlus,
  Sparkles,
  ExternalLink,
  Copy,
} from "lucide-react";
import {
  barcodeValid,
  demoProduct,
  evaluate,
  type Assessment,
  type Product,
  type Profile,
  type Scan,
} from "../domain";
import { request } from "../api";
import BarcodeReader from "../components/BarcodeReader";
import LabelReader from "../components/LabelReader";
const blank: Product = {
  code: "",
  name: "",
  brand: "",
  ingredients: "",
  found: false,
  source: "",
};
export default function ProductPage({
  profile,
  live,
  onSave,
  profileSaved,
}: {
  profile: Profile;
  live: boolean;
  profileSaved: boolean;
  onSave: (scan: Scan) => Promise<void>;
}) {
  const [code, setCode] = useState(""),
    [product, setProduct] = useState<Product | null>(null),
    [verified, setVerified] = useState(false),
    [result, setResult] = useState<Assessment | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  function change(p: Product) {
    setProduct(p);
    setVerified(false);
    setResult(null);
    setMessage("");
  }
  async function lookup() {
    if (!barcodeValid(code)) {
      setMessage("Enter a valid EAN/UPC barcode (8, 12, 13 or 14 digits).");
      return;
    }
    setBusy(true);
    setMessage("");
    setProduct(null);
    setResult(null);
    setVerified(false);
    try {
      const p = await request<Product>("products/" + code);
      setProduct(p);
      setMessage(
        p.found
          ? "Found in Open Beauty Facts. Compare the label with your product."
          : "Product not found. Add the label using photos or type the ingredients.",
      );
    } catch (e) {
      setMessage(
        (e as Error).message + " You can still add the label manually.",
      );
      setProduct({
        ...blank,
        code,
        source: "https://world.openbeautyfacts.org/product/" + code,
      });
    } finally {
      setBusy(false);
    }
  }
  async function explain() {
    if (!product || !result) return;
    setBusy(true);
    setMessage("");
    try {
      if (!live)
        throw new Error(
          "Sign in with Firebase and configure Gemini for a real AI explanation.",
        );
      const res = await request<{ notes: string }>("explain", {
        product,
        profile,
        verified,
      });
      setResult({ ...result, aiNotes: res.notes });
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!product || !result || !verified) return;
    setBusy(true);
    try {
      await onSave({
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        product,
        result,
        favorite: false,
      });
      setMessage("Saved to your journal.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!product) return;
    try {
      await navigator.clipboard.writeText(
        "Barcode: " +
          product.code +
          "\nProduct: " +
          product.name +
          "\nBrand: " +
          product.brand +
          "\nIngredients: " +
          product.ingredients,
      );
      setMessage("Details copied. Review and add them on Open Beauty Facts.");
    } catch {
      setMessage("Clipboard unavailable. Copy from the form manually.");
    }
  }
  const ready = !!product && verified && !!product.ingredients.trim(),
    canContribute =
      ready &&
      !!product?.name.trim() &&
      !!product?.brand.trim() &&
      barcodeValid(product.code);
  return (
    <div className="page-content">
      <div className="page-intro">
        <span className="eyebrow">
          <Barcode size={15} /> PRODUCT LAB
        </span>
        <h1>Read between the lines.</h1>
        <p>
          Scan a barcode, decode the label, and compare it with your own hair
          profile.
        </p>
      </div>
      <div className="page-grid">
        <section className="panel">
          <h2>Find a product</h2>
          <p>
            Look up the barcode in the community-maintained Open Beauty Facts
            database.
          </p>
          <form
            className="search-form"
            onSubmit={(e) => {
              e.preventDefault();
              void lookup();
            }}
          >
            <input
              aria-label="Product barcode"
              inputMode="numeric"
              placeholder="Enter barcode"
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 14))
              }
            />
            <button className="primary" disabled={busy}>
              <Search size={18} /> Look up product
            </button>
          </form>
          <BarcodeReader onCode={setCode} />
          <div className="button-row top-space">
            <button
              className="text-button"
              onClick={() =>
                change({
                  ...blank,
                  code,
                  source: barcodeValid(code)
                    ? "https://world.openbeautyfacts.org/product/" + code
                    : "",
                })
              }
            >
              Add label manually <ArrowRight size={16} />
            </button>
            <button
              className="text-button"
              onClick={() => change({ ...demoProduct })}
            >
              Try a fictional example
            </button>
          </div>
          {product && (
            <div className="product-form">
              <div className="flex-between">
                <h3>Product details</h3>
                <span className="tag">
                  {product.found ? "Database record" : "Manual label"}
                </span>
              </div>
              <label>
                Product name
                <input
                  value={product.name}
                  maxLength={150}
                  onChange={(e) => change({ ...product, name: e.target.value })}
                />
              </label>
              <label>
                Brand
                <input
                  value={product.brand}
                  maxLength={100}
                  onChange={(e) =>
                    change({ ...product, brand: e.target.value })
                  }
                />
              </label>
              {(!product.found || !product.ingredients) && (
                <LabelReader
                  onRead={(ingredients) => change({ ...product, ingredients })}
                />
              )}
              <label>
                Full ingredient list (INCI)
                <textarea
                  rows={7}
                  maxLength={10000}
                  value={product.ingredients}
                  onChange={(e) =>
                    change({ ...product, ingredients: e.target.value })
                  }
                  placeholder="Aqua, Glycerin, …"
                />
              </label>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => {
                    setVerified(e.target.checked);
                    setResult(null);
                  }}
                />{" "}
                I checked and corrected the complete ingredient list against the
                label.
              </label>
              {product.source && (
                <a
                  href={product.source}
                  target="_blank"
                  rel="noreferrer"
                  className="text-button"
                >
                  Open Beauty Facts source <ExternalLink size={15} />
                </a>
              )}
              <button
                className="primary"
                disabled={!ready || busy}
                onClick={() => {
                  setResult(
                    !profileSaved
                      ? {
                          verdict: "Inconclusive",
                          explanation:
                            "Create your personal hair profile first.",
                          matches: [],
                        }
                      : evaluate(product, profile, verified),
                  );
                  setMessage("");
                }}
              >
                Check compatibility <ArrowRight size={18} />
              </button>
            </div>
          )}
          {message && (
            <p role="status" className="notice">
              {message}
            </p>
          )}
        </section>
        <section className="panel result-panel">
          <div className="result-symbol">
            {result?.verdict === "Avoid-list match" ? (
              <AlertTriangle size={32} />
            ) : result?.verdict === "Potential match" ? (
              <CheckCircle2 size={32} />
            ) : (
              <CircleHelp size={32} />
            )}
          </div>
          <h2>{result ? result.verdict : "Your ingredient check"}</h2>
          <p>
            {result?.explanation ||
              "Once the label is verified, your personal avoid-list and profile help us explain the product."}
          </p>
          {result?.matches.length ? (
            <div className="chips">
              {result.matches.map((m) => (
                <span className="chip warning" key={m}>
                  {m}
                </span>
              ))}
            </div>
          ) : null}
          {result && (
            <>
              <button
                className="secondary full"
                onClick={() => void explain()}
                disabled={busy || !ready || !profileSaved}
              >
                <Sparkles size={18} /> Explain with Gemini
              </button>
              {result.aiNotes && (
                <div className="report">
                  <h3>AI explanation</h3>
                  <p>{result.aiNotes}</p>
                </div>
              )}
              <button
                className="primary full"
                disabled={busy || !ready}
                onClick={() => void save()}
              >
                <BookmarkPlus size={19} /> Save to journal
              </button>
            </>
          )}
          <div className="reference-box">
            <h3>Understand your ingredients</h3>
            <p>
              Look up ingredient functions in the COSMILE Europe reference
              database.
            </p>
            <a
              className="text-button"
              href="https://cosmileeurope.eu/inci/"
              target="_blank"
              rel="noreferrer"
            >
              Ingredient reference <ExternalLink size={15} />
            </a>
          </div>
          <p className="muted small">
            This is a cosmetic information tool, not a medical assessment or
            guarantee of safety.
          </p>
          {product && !product.found && canContribute && (
            <div className="reference-box">
              <h3>Help the community</h3>
              <p>
                Copy your reviewed product details and submit them using your
                Open Beauty Facts account. No personal data or photos are sent
                automatically.
              </p>
              <button className="secondary full" onClick={() => void copy()}>
                <Copy size={17} /> Copy reviewed details
              </button>
              <a
                className="text-button"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://world.openbeautyfacts.org/product/" + product.code
                }
              >
                Open contribution page <ExternalLink size={15} />
              </a>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
