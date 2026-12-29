// Plain TypeScript data and functions. Nothing here depends on React or Firebase.
export type Profile = {
  name: string;
  texture: string;
  scalp: string;
  thickness: string;
  treatment: string;
  wash: string;
  goals: string[];
  avoid: string;
};
export const emptyProfile: Profile = {
  name: "",
  texture: "Not sure",
  scalp: "Balanced",
  thickness: "Medium",
  treatment: "None",
  wash: "Every 2–3 days",
  goals: [],
  avoid: "",
};
export const demoProfile: Profile = {
  name: "Alex",
  texture: "Wavy",
  scalp: "Balanced",
  thickness: "Medium",
  treatment: "None",
  wash: "Every 2–3 days",
  goals: ["Reduce frizz", "More hydration"],
  avoid: "Parfum, Fragrance",
};
export type Product = {
  code: string;
  name: string;
  brand: string;
  ingredients: string;
  found: boolean;
  source: string;
};
export type Verdict = "Potential match" | "Avoid-list match" | "Inconclusive";
export type Assessment = {
  verdict: Verdict;
  explanation: string;
  matches: string[];
  aiNotes?: string;
};
export type Scan = {
  id: string;
  product: Product;
  result: Assessment;
  date: string;
  favorite: boolean;
};
export type HairReport = {
  summary: string;
  observations: string[];
  suggestions: string[];
};
export type Step = {
  id: string;
  title: string;
  description: string;
  timing: string;
};
export type Period = "day" | "night";
export const goals = [
  "Reduce frizz",
  "More hydration",
  "Less breakage",
  "More volume",
  "Define waves / curls",
  "Maintain colour",
];
export const demoProduct: Product = {
  code: "",
  name: "Everyday moisture wash",
  brand: "Fictional example",
  ingredients: "Aqua, Glycerin, Cocamidopropyl Betaine, Panthenol, Parfum",
  found: false,
  source: "",
};
export function barcodeValid(code: string) {
  if (!/^\d{8}$|^\d{12}$|^\d{13}$|^\d{14}$/.test(code)) return false;
  const digits = code.split("").map(Number);
  const check = digits.pop()!;
  const sum = digits
    .reverse()
    .reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
const normalize = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");
export function evaluate(
  product: Product,
  profile: Profile,
  verified: boolean,
): Assessment {
  if (!verified || !product.ingredients.trim())
    return {
      verdict: "Inconclusive",
      explanation:
        "Verify the complete ingredient list before checking compatibility.",
      matches: [],
    };
  const ingredients = product.ingredients.split(/[,;\n]+/).map(normalize);
  const avoid = profile.avoid
    .split(/[,;\n]+/)
    .map(normalize)
    .filter(Boolean);
  const matches = avoid.filter((word) =>
    ingredients.some(
      (ingredient) => ingredient === word || ingredient.includes(word),
    ),
  );
  if (matches.length)
    return {
      verdict: "Avoid-list match",
      explanation:
        "An ingredient you chose to avoid appears in the supplied label. Check the original label and avoid using the product if you know you react to it.",
      matches,
    };
  // No match is NOT an allergy or suitability guarantee.
  return {
    verdict: "Potential match",
    explanation:
      "No text match was found against your personal avoid-list. Ingredient concentrations, formula, and individual reactions cannot be assessed from the label alone.",
    matches: [],
  };
}
export function localDate() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
// A small transparent rule-based routine. No AI or arbitrary health scores.
export function makeRoutine(profile: Profile, period: Period): Step[] {
  const curly = ["Curly", "Coily", "Wavy"].includes(profile.texture);
  if (period === "day")
    return [
      {
        id: "refresh",
        title: "Refresh & reset",
        description: curly
          ? "Refresh your lengths with a little water or your usual compatible leave-in."
          : "Gently arrange your hair. Use a light leave-in only if needed.",
        timing: "Morning",
      },
      {
        id: "detangle",
        title: "Detangle gently",
        description: curly
          ? "Use fingers or a wide-tooth comb when hair is conditioned; avoid force."
          : "Start at the ends and gently work upwards.",
        timing: "2 minutes",
      },
      {
        id: "protect",
        title: "Protect your lengths",
        description:
          "If heat styling, use an appropriate heat protectant and a lower setting.",
        timing: "Before styling",
      },
    ];
  return [
    {
      id: "wash",
      title: "Cleanse if needed",
      description:
        profile.scalp === "Oily"
          ? "On wash days, gently cleanse your scalp and rinse thoroughly."
          : "Wash according to your usual schedule; a daily wash is not required.",
      timing: "Wash days",
    },
    {
      id: "condition",
      title: "Condition & care",
      description:
        "On wash days, apply a compatible conditioner to the lengths and rinse as directed.",
      timing: "Wash days",
    },
    {
      id: "sleep",
      title: "Wind down",
      description:
        "Avoid tight styles; let hair dry before bed if practical. Keep your routine comfortable.",
      timing: "Before bed",
    },
  ];
}
