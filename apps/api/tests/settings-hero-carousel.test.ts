/**
 * Hero carousel settings tests (2026-12-07) — the storefront hero can now
 * rotate up to 5 owner-configured images (Admin → Homepage):
 *  - the saved list rides the public projection in order,
 *  - a patch that omits heroImages leaves the list untouched (deep-merge),
 *  - a new list replaces the old one wholesale (array semantics, never merged),
 *  - an emptied list drops out of the projection so the storefront falls back
 *    to the legacy heroImage / approved default photo,
 *  - the DTO caps the list at 5 entries.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryDataClient } from "@annaadhya/data-core";
import { COLLECTIONS, settingsUpdateSchema } from "@annaadhya/contracts";
import { SettingsService } from "../src/modules/settings/settings.service";

process.env.NODE_ENV = "test";

let db: InMemoryDataClient;
let settings: SettingsService;

beforeEach(async () => {
  db = new InMemoryDataClient({ nodeEnv: "test" });
  settings = new SettingsService(db);
});

const IMAGES = ["/images/hero-1.webp", "https://cdn.example.test/hero-2.webp", "/images/hero-3.webp"];

describe("hero carousel settings", () => {
  it("saves the list and projects it on the public settings in order", async () => {
    await settings.get(); // seeds defaults
    await settings.update({ storefront: { heroImages: IMAGES } });

    const doc = await settings.get();
    expect(doc.storefront.heroImages).toEqual(IMAGES);

    const pub = await settings.getPublic();
    expect(pub.storefront.heroImages).toEqual(IMAGES);
    expect(pub.storefront.heroImages?.length).toBe(3);
  });

  it("leaves the list untouched when a patch omits heroImages", async () => {
    await settings.get();
    await settings.update({ storefront: { heroImages: IMAGES } });
    await settings.update({ storefront: { heroHeadline: "Copy only" } });

    const doc = await settings.get();
    expect(doc.storefront.heroHeadline).toBe("Copy only");
    expect(doc.storefront.heroImages).toEqual(IMAGES);
  });

  it("replaces the list wholesale on a new save (arrays are never merged)", async () => {
    await settings.get();
    await settings.update({ storefront: { heroImages: IMAGES } });
    await settings.update({ storefront: { heroImages: ["/images/only.webp"] } });

    const doc = await settings.get();
    expect(doc.storefront.heroImages).toEqual(["/images/only.webp"]);
  });

  it("drops an emptied list from the projection so the storefront falls back", async () => {
    await settings.get();
    await settings.update({ storefront: { heroImages: IMAGES } });
    await settings.update({ storefront: { heroImages: [] } });

    const pub = await settings.getPublic();
    expect(pub.storefront.heroImages).toBeUndefined();
  });

  it("filters blank entries out of the public projection", async () => {
    await settings.get();
    await settings.update({ storefront: { heroImages: ["/images/a.webp", "  ", "/images/b.webp"] } });

    const pub = await settings.getPublic();
    expect(pub.storefront.heroImages).toEqual(["/images/a.webp", "/images/b.webp"]);
  });

  it("caps the list at 5 entries in the settings DTO", () => {
    const five = ["/a.webp", "/b.webp", "/c.webp", "/d.webp", "/e.webp"];
    const six = [...five, "/f.webp"];
    expect(settingsUpdateSchema.shape.storefront.safeParse({ heroImages: five }).success).toBe(true);
    expect(settingsUpdateSchema.shape.storefront.safeParse({ heroImages: six }).success).toBe(false);
  });
});
