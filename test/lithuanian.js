const humanizeDuration = require("..");
const { test } = require("node:test");
const assert = require("node:assert/strict");

test("Lithuanian fractional months", () => {
  const h = humanizeDuration.humanizer({ language: "lt", units: ["mo"] });
  assert.strictEqual(h(1.5 * h.unitMeasures.mo), "1,5 mėnesio");
  assert.strictEqual(h(2 * h.unitMeasures.mo), "2 mėnesiai");
});

test("Lithuanian fractional years", () => {
  const h = humanizeDuration.humanizer({ language: "lt", units: ["y"] });
  assert.strictEqual(h(1.5 * h.unitMeasures.y), "1,5 metų");
  assert.strictEqual(h(2 * h.unitMeasures.y), "2 metai");
});
