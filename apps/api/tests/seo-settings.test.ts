/**
 * SEO settings + meta-keywords tests — the 2026-12-07 site-wide SEO console and
 * per-product keywords feature:
 *   - the settings singleton gains a `seo` group (metaTitle / metaDescription /
 *     keywords, blank = storefront approved defaults); the public projection
 *     exposes it because it renders into <head> — public by nature.
 *   - legacy settings docs written before the group existed must surface blank
 *     defaults through the deep-merge guard, never undefined.
 *   - a settings patch from the SEO console touches only the seo group (every
 *     other group survives — the console sends just { seo: … }).
 *   - ProductUpsert accepts seo.keywords and persists it round-trip (product
 *     pages merge it with the site-wide list).
 * Runs the services directly against the in-memory provider (prod code paths).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryDataClient } from "@annaadhya/data-core";
import { COLLECTIONS, type CategoryDoc, type ProductUpsertDto } from "@annaadhya/contracts";
import { SettingsService } from "../src/modules/settings/settings.service";
import { CatalogueService } from "../src/modules/catalogue/catalogue.service";

process.env.NODE_ENV = "test";

const NOW = 1_760_000_000_000;

let db: InMemoryDataClient;
let settings: SettingsService;
let catalogue: CatalogueService;

beforeEach(async () => {
  db = new InMemoryDataClient({ nodeEnv: "test" });
  settings = new SettingsService(db);
  catalogue = new CatalogueService(db);
  const category: CategoryDoc = {
    id: "cat_honey",
    slug: "honey",
    name: "Honey",
    tagline: "",
    description: "",
    sortOrder: 1,
    isReady: true,
    status: "published",
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: false,
  };
  await db.set(COLLECTIONS.categories, category.id, category);
});

describe("site-wide seo settings", () => {
  it("fresh boot seeds a blank seo group on the public projection", async () => {
    const pub = await settings.getPublic();
    expect(pub.seo).toEqual({ metaTitle: "", metaDescription: "", keywords: "" });
  });

  it("a legacy settings doc without the seo group surfaces blank defaults, never undefined", async () => {
    await db.set(COLLECTIONS.settings, "global", {
      id: "global",
      updatedAt: Date.now(),
      store: {
        name: "Store",
        legalName: "Store",
        supportEmail: "s@s.test",
        supportPhone: "",
        addressLines: [],
        socialLinks: {},
        announcement: { enabled: false, message: "" },
      },
    });
    const pub = await settings.getPublic();
    expect(pub.seo).toEqual({ metaTitle: "", metaDescription: "", keywords: "" });
    expect(pub.store.name).toBe("Store"); // stored values still win
  });

  it("an SEO console patch (only the seo group) lands on the public projection", async () => {
    await settings.get(); // seeds defaults
    await settings.update({
      seo: {
        metaTitle: "Annaadhya — Raw Wild Forest Honey",
        metaDescription: "Raw honey, kesar and dry fruits from Meerut.",
        keywords: "raw honey, wild forest honey, kesar saffron",
      },
    });
    const pub = await settings.getPublic();
    expect(pub.seo).toEqual({
      metaTitle: "Annaadhya — Raw Wild Forest Honey",
      metaDescription: "Raw honey, kesar and dry fruits from Meerut.",
      keywords: "raw honey, wild forest honey, kesar saffron",
    });
  });

  it("an seo-only patch leaves every other settings group untouched", async () => {
    await settings.get();
    await settings.update({ store: { name: "Annaadhya Products", supportPhone: "+91 90000 00000" } });
    await settings.update({ seo: { keywords: "gift jars, honey" } });
    const doc = await settings.get();
    expect(doc.store.name).toBe("Annaadhya Products");
    expect(doc.store.supportPhone).toBe("+91 90000 00000");
    expect(doc.seo.keywords).toBe("gift jars, honey");
    expect(doc.seo.metaTitle).toBe(""); // untouched by the keywords-only patch
  });
});

describe("product-level meta keywords", () => {
  const baseDto = (over: Partial<ProductUpsertDto> = {}): ProductUpsertDto => ({
    sku: "AN-HNY-SEO",
    name: "Wild Forest Honey",
    subtitle: "Raw, single-origin, unfiltered",
    description: "Harvested from the wild forests — nothing added, nothing removed.",
    categoryId: "cat_honey",
    typeLabel: "Wild forest / multifloral",
    status: "published",
    images: [{ url: "/demo-images/forest-honey.svg", alt: "product" }],
    giftItem: false,
    seo: {},
    variants: [
      {
        sku: "AN-HNY-SEO-500",
        packLabel: "500g",
        grams: 500,
        pricePaise: 45_000,
        mrpPaise: 60_000,
        status: "published",
        stockOnHand: 20,
        lowStockThreshold: 5,
        sortOrder: 0,
      },
    ],
    ...over,
  });

  it("persists seo.keywords on create and returns it on the saved product", async () => {
    const saved = await catalogue.upsertProduct(
      baseDto({ seo: { title: "Wild Forest Honey — Raw & Unfiltered", keywords: "raw honey, wild forest honey, unfiltered honey" } }),
    );
    expect(saved.seo?.keywords).toBe("raw honey, wild forest honey, unfiltered honey");
    expect(saved.seo?.title).toBe("Wild Forest Honey — Raw & Unfiltered");
  });

  it("round-trips keywords through a later update (the form always sends the seo group)", async () => {
    const created = await catalogue.upsertProduct(baseDto({ seo: { keywords: "raw honey" } }));
    const updated = await catalogue.upsertProduct(
      baseDto({ sku: "AN-HNY-SEO", name: "Wild Forest Honey", seo: { keywords: "raw honey, gift jars" } }),
      created.id,
    );
    expect(updated.seo?.keywords).toBe("raw honey, gift jars");
  });

  it("omitting keywords keeps the shape valid (old clients never send it)", async () => {
    const saved = await catalogue.upsertProduct(baseDto());
    expect(saved.seo).toEqual({});
  });
});
