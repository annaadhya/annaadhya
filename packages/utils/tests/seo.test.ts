import { describe, expect, it } from "vitest";
import { splitKeywords } from "../src/seo";

describe("splitKeywords", () => {
  it("returns [] for blank input", () => {
    expect(splitKeywords(undefined)).toEqual([]);
    expect(splitKeywords(null)).toEqual([]);
    expect(splitKeywords("")).toEqual([]);
    expect(splitKeywords("   ,  ,, ")).toEqual([]);
  });

  it("splits on commas and trims entries", () => {
    expect(splitKeywords("raw honey, wild forest honey ,  kesar")).toEqual([
      "raw honey",
      "wild forest honey",
      "kesar",
    ]);
  });

  it("de-duplicates case-insensitively keeping the first spelling", () => {
    expect(splitKeywords("Raw Honey, raw honey, RAW HONEY, saffron")).toEqual([
      "Raw Honey",
      "saffron",
    ]);
  });

  it("preserves order (first occurrence wins)", () => {
    expect(splitKeywords("kesar, honey, kesar, dry fruits")).toEqual([
      "kesar",
      "honey",
      "dry fruits",
    ]);
  });

  it("caps the list at the default 30 entries", () => {
    const input = Array.from({ length: 40 }, (_, i) => `kw${i + 1}`).join(", ");
    const out = splitKeywords(input);
    expect(out).toHaveLength(30);
    expect(out[0]).toBe("kw1");
    expect(out[29]).toBe("kw30");
  });

  it("honours a custom cap", () => {
    const input = "a, b, c, d, e";
    expect(splitKeywords(input, 3)).toEqual(["a", "b", "c"]);
  });

  it("merges product + site lists the way the PDP composes them", () => {
    const merged = splitKeywords(
      ["wild honey , jeera honey", "Wild Honey, gift jars"].filter(Boolean).join(","),
    );
    expect(merged).toEqual(["wild honey", "jeera honey", "gift jars"]);
  });
});
