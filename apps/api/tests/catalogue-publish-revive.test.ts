/**
 * Publish-revive regression tests — the 2026-12-07 storefront bug where a product
 * showed "Active · Published" in the admin console but never appeared on the shop
 * page: its pack variants carried status "archived" (inherited from an earlier
 * product-level Archive, or from a Duplicate of such a product), and the public
 * listing skips products without at least one published variant. The admin UI has
 * no per-variant status control, so publishing the product could never repair the
 * stale variant statuses. upsertProduct now revives archived variants whenever the
 * product itself is saved as published. Runs the service directly against the
 * in-memory provider (prod code paths).
 */
import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryDataClient } from "@annaadhya/data-core";
import {
  COLLECTIONS,
  type CategoryDoc,
  type ListQueryDto,
  type ProductDoc,
  type ProductUpsertDto,
  type ProductVariantDoc,
} from "@annaadhya/contracts";
import { CatalogueService } from "../src/modules/catalogue/catalogue.service";

process.env.NODE_ENV = "test";

const NOW = 1_760_000_000_000;

let db: InMemoryDataClient;
let catalogue: CatalogueService;

function mkProduct(over: Partial<ProductDoc> & { id: string; sku: string; slug: string; name: string }): ProductDoc {
  return {
    subtitle: "Dark as midnight, sweet as a little spell",
    description: "A mysterious midnight-black honey with a wickedly sweet spell.",
    categoryId: "cat_honey",
    typeLabel: "Midnight Bloom",
    status: "published",
    images: [{ url: "/demo-images/witch-honey.svg", alt: "product" }],
    giftItem: false,
    seo: {},
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: false,
    ...over,
  };
}

function mkVariant(over: Partial<ProductVariantDoc> & { id: string; sku: string; productId: string }): ProductVariantDoc {
  return {
    packLabel: "1kg",
    grams: 1000,
    pricePaise: 80_000,
    mrpPaise: 100_000,
    status: "published",
    stockOnHand: 10,
    reservedQty: 0,
    lowStockThreshold: 5,
    createdAt: NOW,
    updatedAt: NOW,
    isDemo: false,
    ...over,
  };
}

/** Public listing query, as the storefront shop page sends it (defaults, in-stock only). */
function listQ(over: Partial<ListQueryDto> = {}): ListQueryDto {
  return {
    search: undefined,
    category: undefined,
    minPricePaise: undefined,
    maxPricePaise: undefined,
    sort: "relevance",
    page: 1,
    pageSize: 12,
    includeUnavailable: false,
    ...over,
  };
}

/** Upsert payload mirroring what the admin form sends for the trapped product:
 *  the product is set to Active·Published while the inherited variant rows still
 *  carry status "archived" (no console control exposes that field). */
function publishDto(over: Partial<ProductUpsertDto> & { sku: string; name: string }): ProductUpsertDto {
  return {
    subtitle: "Dark as midnight, sweet as a little spell",
    description: "A mysterious midnight-black honey with a wickedly sweet spell.",
    categoryId: "cat_honey",
    typeLabel: "Midnight Bloom",
    status: "published",
    images: [{ url: "/demo-images/witch-honey.svg", alt: "product" }],
    giftItem: false,
    seo: {},
    variants: [
      {
        sku: "WITCH-5-C2",
        packLabel: "5kg",
        grams: 5000,
        pricePaise: 450_000,
        mrpPaise: 500_000,
        status: "archived",
        stockOnHand: 10,
        lowStockThreshold: 5,
        sortOrder: 0,
      },
      {
        sku: "WITCH-1-C2",
        packLabel: "1kg",
        grams: 1000,
        pricePaise: 80_000,
        mrpPaise: 100_000,
        status: "archived",
        stockOnHand: 10,
        lowStockThreshold: 5,
        sortOrder: 1,
      },
    ],
    ...over,
  };
}

/** Seeds the exact production trap: a published product whose variants are archived. */
async function seedTrappedProduct(): Promise<ProductDoc> {
  const product = mkProduct({ id: "prod_witch-c", sku: "WITCH-167-C", slug: "witch-honey-copy", name: "Witch Honey (Copy)" });
  await db.set(COLLECTIONS.products, product.id, product);
  await db.set(
    COLLECTIONS.productVariants,
    "var_witch-5-c2",
    mkVariant({ id: "var_witch-5-c2", sku: "WITCH-5-C2", productId: product.id, status: "archived" }),
  );
  await db.set(
    COLLECTIONS.productVariants,
    "var_witch-1-c2",
    mkVariant({ id: "var_witch-1-c2", sku: "WITCH-1-C2", productId: product.id, status: "archived" }),
  );
  return product;
}

beforeEach(async () => {
  db = new InMemoryDataClient({ nodeEnv: "test" });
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

describe("publish-revive: published products never keep archived packs", () => {
  it("hides a published product whose variants are all archived (the reported bug)", async () => {
    await seedTrappedProduct();
    const page = await catalogue.listProducts(listQ());
    expect(page.total).toBe(0); // shop page: invisible despite status "published"
    const overview = await catalogue.overview();
    expect(overview.totalProducts).toBe(0); // category pill counts agree
  });

  it("revives archived variants when the product is saved as published", async () => {
    await seedTrappedProduct();
    const saved = await catalogue.upsertProduct(publishDto({ sku: "WITCH-167-C", name: "Witch Honey (Copy)" }), "prod_witch-c");
    expect(saved.status).toBe("published");
    expect(saved.variants.map((v) => v.status)).toEqual(["published", "published"]);

    const page = await catalogue.listProducts(listQ());
    expect(page.total).toBe(1);
    expect(page.items[0].name).toBe("Witch Honey (Copy)");

    const overview = await catalogue.overview();
    expect(overview.totalProducts).toBe(1);
    const honey = overview.categories.find((c) => c.slug === "honey");
    expect(honey?.productCount).toBe(1);
  });

  it("reviving preserves variant identity and in-flight reservations (dto stock wins, as the form sends it)", async () => {
    await seedTrappedProduct();
    await db.update(COLLECTIONS.productVariants, "var_witch-1-c2", { reservedQty: 3, stockOnHand: 12 });
    const saved = await catalogue.upsertProduct(publishDto({ sku: "WITCH-167-C", name: "Witch Honey (Copy)" }), "prod_witch-c");
    const oneKg = saved.variants.find((v) => v.sku === "WITCH-1-C2");
    expect(oneKg).toBeDefined();
    expect(oneKg!.id).toBe("var_witch-1-c2"); // same doc revived, not recreated
    expect(oneKg!.status).toBe("published");
    expect(oneKg!.stockOnHand).toBe(10); // payload stock field wins, exactly like a normal edit
    expect(oneKg!.reservedQty).toBe(3); // in-flight checkout reservations are never reset
  });

  it("a draft save does not revive archived variants (Draft Staging stays honest)", async () => {
    await seedTrappedProduct();
    const saved = await catalogue.upsertProduct(
      publishDto({ sku: "WITCH-167-C", name: "Witch Honey (Copy)", status: "draft" }),
      "prod_witch-c",
    );
    expect(saved.variants.every((v) => v.status === "archived")).toBe(true);
    expect((await catalogue.listProducts(listQ())).total).toBe(0);
  });

  it("publishing with draft variant rows leaves the drafts untouched (explicit staging)", async () => {
    const created = await catalogue.upsertProduct(
      publishDto({
        sku: "WITCH-NEW",
        name: "Witch Honey Batch 2",
        variants: [
          {
            sku: "WITCH-NEW-1",
            packLabel: "1kg",
            grams: 1000,
            pricePaise: 80_000,
            status: "draft",
            stockOnHand: 10,
            lowStockThreshold: 5,
          },
        ],
      }),
    );
    expect(created.status).toBe("published");
    expect(created.variants.map((v) => v.status)).toEqual(["draft"]);
    expect((await catalogue.listProducts(listQ())).total).toBe(0);
  });

  it("deleting a variant row on a published product still archives it (leftover sweep intact)", async () => {
    const created = await catalogue.upsertProduct(
      publishDto({
        sku: "WITCH-LIVE",
        name: "Witch Honey Live",
        variants: [
          { sku: "WITCH-LIVE-1", packLabel: "1kg", grams: 1000, pricePaise: 80_000, status: "published", stockOnHand: 10, lowStockThreshold: 5 },
          { sku: "WITCH-LIVE-5", packLabel: "5kg", grams: 5000, pricePaise: 450_000, status: "published", stockOnHand: 10, lowStockThreshold: 5 },
        ],
      }),
    );
    expect((await catalogue.listProducts(listQ())).total).toBe(1);

    // Second save keeps only the 1kg row — the 5kg pack is omitted from the payload.
    const saved = await catalogue.upsertProduct(
      publishDto({
        sku: "WITCH-LIVE",
        name: "Witch Honey Live",
        variants: [
          { sku: "WITCH-LIVE-1", packLabel: "1kg", grams: 1000, pricePaise: 80_000, status: "published", stockOnHand: 10, lowStockThreshold: 5 },
        ],
      }),
      created.id,
    );
    // attachVariants reports every pack of the product, leftovers included —
    // assert per SKU: the kept pack published, the removed pack archived.
    expect(saved.variants.find((v) => v.sku === "WITCH-LIVE-1")?.status).toBe("published");
    expect(saved.variants.find((v) => v.sku === "WITCH-LIVE-5")?.status).toBe("archived");
    const rows = await db.list<ProductVariantDoc>(COLLECTIONS.productVariants, {
      where: [{ field: "productId", op: "==", value: created.id }],
    });
    expect(rows.find((v) => v.sku === "WITCH-LIVE-5")?.status).toBe("archived");
  });
});
