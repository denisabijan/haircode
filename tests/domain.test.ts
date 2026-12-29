import { test } from "node:test";
import assert from "node:assert/strict";
import {
  barcodeValid,
  demoProfile,
  demoProduct,
  evaluate,
  makeRoutine,
  localDate,
} from "../src/domain";
test("EAN-13 checksum rejects wrong check digits", () => {
  assert.equal(barcodeValid("4006381333931"), true);
  assert.equal(barcodeValid("4006381333930"), false);
  assert.equal(barcodeValid("abc"), false);
});
test("unverified ingredient list is inconclusive", () =>
  assert.equal(
    evaluate(demoProduct, demoProfile, false).verdict,
    "Inconclusive",
  ));
test("ingredient match is case insensitive", () =>
  assert.deepEqual(
    evaluate(demoProduct, { ...demoProfile, avoid: "PARFUM" }, true).matches,
    ["parfum"],
  ));
test("no avoid-list match is not a safety guarantee", () => {
  const result = evaluate(
    demoProduct,
    { ...demoProfile, avoid: "Sodium Chloride" },
    true,
  );
  assert.equal(result.verdict, "Potential match");
  assert.match(result.explanation, /cannot be assessed/);
});
test("day and night routines are separate and use profile settings", () => {
  const day = makeRoutine(demoProfile, "day"),
    night = makeRoutine(demoProfile, "night");
  assert.equal(day.length, 3);
  assert.equal(night.length, 3);
  assert.notEqual(day[0].id, night[0].id);
  assert.notEqual(
    makeRoutine({ ...demoProfile, texture: "Straight" }, "day")[0].description,
    day[0].description,
  );
});
test("routine dates are local YYYY-MM-DD values", () =>
  assert.match(localDate(), /^\d{4}-\d{2}-\d{2}$/));
