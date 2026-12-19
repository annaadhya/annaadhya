/**
 * Blog / Journal service tests — run the real services against the in-memory
 * provider (exact production code paths).
 *
 * Pins the behaviours the journal depends on:
 *   - shipped editorial categories seed idempotently and are admin-manageable
 *   - drafts and future-scheduled posts are NEVER public; due-scheduled are
 *   - publishing requires content; slugs are unique across all articles
 *   - search / category / tag filters + pagination on the public list
 *   - the homepage roundtrip (featured, latest, popular, category counts)
 *   - related + older/newer navigation and view counting
 *   - the scheduled-publish sweeper formalizes due posts without any admin
 *   - duplicate produces an independent draft
 *   - the media library: dimension parsing, registration, usage-guarded delete
 */
import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, afterEach, describe, expect, it } from "vitest";
import { InMemoryDataClient } from "@annaadhya/data-core";
import {
  blogArticleUpsertSchema,
  COLLECTIONS,
  type AuthPrincipal,
  type BlogArticleDoc,
} from "@annaadhya/contracts";
import { loadEnv, resetEnvCache } from "../src/config/env";
import { BlogService } from "../src/modules/blog/blog.service";
import { MediaLibraryService, imageDimensions } from "../src/modules/media/media-library.service";

process.env.NODE_ENV = "test";
process.env.DATA_PROVIDER = "memory";

let db: InMemoryDataClient;
let blog: BlogService;
let library: MediaLibraryService;

const author: AuthPrincipal = {
  uid: "blog-author",
  email: "author@test.dev",
  provider: "dev",
  role: "owner",
  displayName: "Gourav S.",
  permissions: ["blog:read", "blog:write", "media:write"],
  isStaff: true,
};

/** A full article payload (published by default) with real editorial blocks. */
function articleBody(slug: string, overrides: Partial<Record<string, unknown>> = {}) {
  return blogArticleUpsertSchema.parse({
    title: `Forest Honey of the Doon Valley — ${slug}`,
    slug,
    subtitle: "A slow walk through wild apiaries",
    content: {
      kind: "document",
      lede: "Raw honey tastes like the season it was harvested in.",
      sections: [
        {
          id: "intro",
          title: "Intro",
          blocks: [
            { type: "heading", text: "Why raw honey differs", level: 2 },
            { type: "paragraph", text: "Raw honey keeps the enzymes and pollen of its season **alive**." },
            { type: "quote", text: "The hive writes the recipe.", attribution: "A beekeeper" },
          ],
        },
        {
          id: "harvest",
          title: "Harvest notes",
          blocks: [
            { type: "paragraph", text: "Wild forest honey crystallises slower because of its sugar profile." },
          ],
        },
      ],
    },
    tags: ["raw honey", "forest"],
    status: "published",
    ...overrides,
  });
}

/** Minimal PNG (3×2) for the dimension parser — signature + IHDR, no CRC checks. */
function pngBuffer(width: number, height: number): Buffer {
  const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(21);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write("IHDR", 4, "latin1");
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  ihdr[16] = 8; // bit depth
  ihdr[17] = 6; // colour type RGBA
  return Buffer.concat([header, ihdr, Buffer.alloc(4)]);
}

/** Minimal JPEG (4×9) — SOI + SOF0 with dimensions + EOI. */
function jpegBuffer(width: number, height: number): Buffer {
  const buf = Buffer.alloc(16);
  buf[0] = 0xff; buf[1] = 0xd8;
  buf[2] = 0xff; buf[3] = 0xc0;
  buf.writeUInt16BE(11, 4);
  buf[6] = 8; // precision
  buf.writeUInt16BE(height, 7);
  buf.writeUInt16BE(width, 9);
  buf[11] = 1; // components
  buf[12] = 0; buf[13] = 0; buf[14] = 0xff; buf[15] = 0xd9;
  return buf;
}

beforeAll(async () => {
  db = new InMemoryDataClient({ nodeEnv: "test" });
  blog = new BlogService(db);
  library = new MediaLibraryService(db);
  resetEnvCache();
  loadEnv();
});

/* ------------------------------- categories -------------------------------- */

describe("Blog categories", () => {
  it("seeds the seven shipped editorial categories exactly once", async () => {
    const first = await blog.listCategories();
    expect(first.map((c) => c.slug)).toEqual([
      "honey-and-its-benefits", "kesar-saffron", "dry-fruits-nutrition", "health-wellness",
      "food-recipes", "traditional-indian-knowledge", "buying-guides",
    ]);
    const again = await blog.listCategories();
    expect(again).toHaveLength(first.length);
    expect(again[0].id).toBe(first[0].id);
  });

  it("creates, updates and refuses duplicate slugs", async () => {
    const created = await blog.createCategory({ name: "Monsoon Harvests" });
    expect(created.slug).toBe("monsoon-harvests");
    await expect(blog.createCategory({ name: "Monsoon Harvests", slug: "monsoon-harvests" })).rejects.toMatchObject({
      status: 409,
    });
    const renamed = await blog.updateCategory(created.id, { name: "Monsoon Diaries" });
    expect(renamed.name).toBe("Monsoon Diaries");
    expect(renamed.slug).toBe("monsoon-harvests"); // slug stable unless explicitly changed
    await blog.deleteCategory(created.id);
    await expect(blog.deleteCategory(created.id)).rejects.toMatchObject({ status: 404 });
  });

  it("refuses deleting a category that still has articles", async () => {
    const honey = (await blog.listCategories())[0];
    await blog.createArticle(articleBody("delete-guard", { categoryId: honey.id }), author);
    await expect(blog.deleteCategory(honey.id)).rejects.toMatchObject({ status: 409 });
  });
});

/* ----------------------------- article lifecycle --------------------------- */

describe("Blog articles — lifecycle and visibility", () => {
  /** Each test starts from a clean slate (articles only — categories persist). */
  afterEach(async () => {
    const articles = await db.list<BlogArticleDoc>(COLLECTIONS.blogArticles);
    for (const a of articles) await db.delete(COLLECTIONS.blogArticles, a.id);
  });

  it("publishes, appears publicly, then disappears after unpublishing", async () => {
    const created = await blog.createArticle(articleBody("lifecycle"), author);
    expect(created.status).toBe("published");
    expect(created.readingMinutes).toBeGreaterThan(0);
    expect(created.searchText).toContain("crystallises");

    const list = await blog.listPublicPosts({});
    expect(list.items.map((p) => p.slug)).toContain("lifecycle");

    await blog.setArticleStatus(created.id, "draft", undefined, author);
    const after = await blog.listPublicPosts({});
    expect(after.items.map((p) => p.slug)).not.toContain("lifecycle");
    await expect(blog.getPublicArticle("lifecycle")).rejects.toMatchObject({ status: 404 });
  });

  it("refuses publishing an empty article and duplicate slugs (drafts included)", async () => {
    await expect(
      blog.createArticle(
        blogArticleUpsertSchema.parse({
          title: "Empty shell",
          slug: "empty-shell",
          content: { kind: "document", sections: [{ blocks: [] }] },
          tags: [],
          status: "published",
        }),
        author,
      ),
    ).rejects.toMatchObject({ status: 422 });

    await blog.createArticle(articleBody("twin"), author);
    await expect(blog.createArticle(articleBody("twin"), author)).rejects.toMatchObject({ status: 409 });
  });

  it("hides drafts and future-scheduled posts publicly, but shows due-scheduled ones", async () => {
    const future = Date.now() + 6 * 60 * 60 * 1000;
    await blog.createArticle(articleBody("future-post", { status: "scheduled", publishAt: future }), author);
    await blog.createArticle(articleBody("due-post", { status: "scheduled", publishAt: Date.now() - 1000 }), author);
    await blog.createArticle(articleBody("quiet-draft", { status: "draft" }), author);

    const slugs = (await blog.listPublicPosts({})).items.map((p) => p.slug);
    expect(slugs).toContain("due-post");
    expect(slugs).not.toContain("future-post");
    expect(slugs).not.toContain("quiet-draft");
    // Reading pages agree with the list.
    await expect(blog.getPublicArticle("future-post")).rejects.toMatchObject({ status: 404 });
    await expect(blog.getPublicArticle("quiet-draft")).rejects.toMatchObject({ status: 404 });
    expect((await blog.getPublicArticle("due-post")).slug).toBe("due-post");
  });

  it("the sweeper formalizes due scheduled posts and leaves future ones alone", async () => {
    const future = Date.now() + 60_000;
    const due = await blog.createArticle(articleBody("sweep-due", { status: "scheduled", publishAt: Date.now() - 50_000 }), author);
    await blog.createArticle(articleBody("sweep-future", { status: "scheduled", publishAt: future }), author);

    const flipped = await blog.publishDueScheduled();
    expect(flipped).toBe(1);
    const flippedDoc = await blog.getArticleById(due.id);
    expect(flippedDoc.status).toBe("published");
    expect(flippedDoc.publishedAt).toBe(flippedDoc.publishAt);
    const futureDoc = (await db.list<BlogArticleDoc>(COLLECTIONS.blogArticles)).find((a) => a.slug === "sweep-future");
    expect(futureDoc?.status).toBe("scheduled");
  });
});

/* --------------------------- filters, paging, home ------------------------- */

describe("Blog articles — search, filters, pagination, home", () => {
  beforeAll(async () => {
    const [honey, saffron, recipes] = await blog.listCategories();
    await blog.createArticle(
      articleBody("search-a", { categoryId: honey.id, tags: ["raw honey", "monsoon"], featured: true }),
      author,
    );
    await blog.createArticle(articleBody("search-b", { categoryId: saffron.id, tags: ["kesar"] }), author);
    await blog.createArticle(articleBody("search-c", { categoryId: recipes.id, tags: ["sweets"] }), author);
    await blog.createArticle(
      articleBody(
        "search-draft",
        { categoryId: recipes.id, status: "draft", content: blogArticleUpsertSchema.shape.content.parse({
            kind: "document",
            sections: [{ blocks: [{ type: "paragraph", text: "Kesar milk peda recipe inside." }] }],
          }) },
      ),
      author,
    );
  });

  afterAll(async () => {
    const articles = await db.list<BlogArticleDoc>(COLLECTIONS.blogArticles);
    for (const a of articles) await db.delete(COLLECTIONS.blogArticles, a.id);
  });

  it("search matches title and tag text — never drafts", async () => {
    // Article titles embed their slug (see articleBody), so each slug is a unique needle.
    const byTitle = await blog.listPublicPosts({ search: "search-a" });
    expect(byTitle.items.map((p) => p.slug)).toEqual(["search-a"]);
    // "kesar" appears in search-b's tags AND in search-d's draft body — the draft must never match.
    const byTag = await blog.listPublicPosts({ search: "kesar" });
    expect(byTag.items.map((p) => p.slug)).toEqual(["search-b"]);
    // Draft-only text ("peda") never matches anything publicly.
    const draftOnly = await blog.listPublicPosts({ search: "peda" });
    expect(draftOnly.total).toBe(0);
  });

  it("filters by category slug and tag, and pages deterministically", async () => {
    const recipes = (await blog.listCategories()).find((c) => c.slug === "food-recipes")!;
    // search-draft is a draft → only 0 published in recipes
    const categoryPage = await blog.listPublicPosts({ categorySlug: recipes.slug });
    expect(categoryPage.total).toBe(0);
    const tagged = await blog.listPublicPosts({ tag: "monsoon" });
    expect(tagged.items.map((p) => p.slug)).toEqual(["search-a"]);

    const page1 = await blog.listPublicPosts({ pageSize: 2 });
    expect(page1.items).toHaveLength(2);
    expect(page1.hasMore).toBe(true);
    const page2 = await blog.listPublicPosts({ pageSize: 2, page: 2 });
    expect(page2.items).toHaveLength(1);
    expect(page2.hasMore).toBe(false);
    // Newest-first default ordering, stable across pages.
    const all = [...page1.items, ...page2.items].map((p) => p.slug);
    expect(all).toEqual(["search-c", "search-b", "search-a"]);
  });

  it("home data picks the featured hero, excludes it from latest, ranks popular by views", async () => {
    const home = await blog.homeData();
    expect(home.totalPublished).toBe(3);
    expect(home.featured?.slug).toBe("search-a");
    expect(home.latest.map((p) => p.slug)).toEqual(["search-c", "search-b"]);
    expect(home.popular).toHaveLength(0); // no views yet

    await blog.recordView("search-b");
    await blog.recordView("search-b");
    await blog.recordView("search-c");
    const home2 = await blog.homeData();
    expect(home2.popular.map((p) => p.slug)).toEqual(["search-b", "search-c"]);

    const popularList = await blog.listPublicPosts({ sort: "popular" });
    expect(popularList.items[0].slug).toBe("search-b");
  });

  it("categories expose published-article counts only", async () => {
    const publicCategories = await blog.listPublicCategories();
    const honey = publicCategories.find((c) => c.slug === "honey-and-its-benefits");
    const saffron = publicCategories.find((c) => c.slug === "kesar-saffron");
    expect(honey?.articleCount).toBe(1);
    expect(saffron?.articleCount).toBe(1);
  });
});

/* ----------------------- article page navigation + views -------------------- */

describe("Blog articles — reading page navigation", () => {
  beforeAll(async () => {
    await blog.createArticle(articleBody("nav-1"), author);
    await blog.createArticle(articleBody("nav-2"), author);
    await blog.createArticle(articleBody("nav-3"), author);
  });

  afterAll(async () => {
    const articles = await db.list<BlogArticleDoc>(COLLECTIONS.blogArticles);
    for (const a of articles) await db.delete(COLLECTIONS.blogArticles, a.id);
  });

  it("orders older/newer correctly and stacks related from the same category first", async () => {
    // Created 1, 2, 3 — the newest-first public order is [nav-3, nav-2, nav-1].
    const middle = await blog.getPublicArticle("nav-2");
    expect(middle.newer?.slug).toBe("nav-3");
    expect(middle.older?.slug).toBe("nav-1");
    expect(middle.related.map((p) => p.slug)).toEqual(["nav-3", "nav-1"]);

    const oldest = await blog.getPublicArticle("nav-1");
    expect(oldest.older).toBeNull();
    expect(oldest.newer?.slug).toBe("nav-2");

    const newest = await blog.getPublicArticle("nav-3");
    expect(newest.newer).toBeNull();
    expect(newest.older?.slug).toBe("nav-2");
  });

  it("view pings only count public articles", async () => {
    await blog.createArticle(articleBody("nav-draft", { status: "draft" }), author);
    expect((await blog.recordView("nav-2")).recorded).toBe(true);
    expect((await blog.recordView("nav-draft")).recorded).toBe(false);
    const doc = (await db.list<BlogArticleDoc>(COLLECTIONS.blogArticles)).find((a) => a.slug === "nav-2");
    expect(doc?.views).toBe(1);
  });
});

/* ------------------------------- duplicate --------------------------------- */

describe("Blog articles — duplicate", () => {
  it("creates an independent draft with a unique slug and zeroed views", async () => {
    const original = await blog.createArticle(articleBody("dup-me", { featured: true }), author);
    await blog.recordView("dup-me");
    const copy = await blog.duplicateArticle(original.id, author);
    expect(copy.id).not.toBe(original.id);
    expect(copy.slug).toBe("dup-me-copy");
    expect(copy.title.endsWith("(Copy)")).toBe(true);
    expect(copy.status).toBe("draft");
    expect(copy.views).toBe(0);
    expect(copy.featured).toBe(true);
    // Duplicating twice still yields unique slugs.
    const copy2 = await blog.duplicateArticle(original.id, author);
    expect(copy2.slug).toBe("dup-me-copy-2");
  });
});

/* ------------------------------ media library ------------------------------ */

describe("Media library", () => {
  it("parses PNG and JPEG dimensions from headers", () => {
    expect(imageDimensions(pngBuffer(3, 2))).toEqual({ width: 3, height: 2 });
    expect(imageDimensions(jpegBuffer(4, 9))).toEqual({ width: 4, height: 9 });
    expect(imageDimensions(Buffer.from("not an image at all"))).toBeUndefined();
  });

  it("registers uploads, lists them and updates alt text", async () => {
    const stored = {
      url: "https://cdn.test/uploads/annaadhya/blog/202601/1-abc-forest.png",
      storagePath: "annaadhya/blog/202601/1-abc-forest.png",
      bytes: 1234,
      mimeType: "image/png",
    };
    const doc = await library.recordUpload(stored, "forest.png", "annaadhya/blog", pngBuffer(640, 360), "Gourav S.");
    expect(doc.width).toBe(640);
    expect(doc.height).toBe(360);
    expect(doc.uploadedByName).toBe("Gourav S.");

    const listed = await library.list({});
    expect(listed.map((m) => m.storagePath)).toContain(stored.storagePath);
    const updated = await library.updateAlt(doc.id, "Wild forest honey being poured");
    expect(updated.alt).toBe("Wild forest honey being poured");
  });

  it("refuses deleting media still referenced by content, then allows it", async () => {
    const stored = {
      url: "https://cdn.test/uploads/annaadhya/blog/202601/2-def-jar.png",
      storagePath: "annaadhya/blog/202601/2-def-jar.png",
      bytes: 10,
      mimeType: "image/png",
    };
    const doc = await library.recordUpload(stored, "jar.png", "annaadhya/blog", undefined, undefined);
    // A blog article embeds the image → delete refused with the usage named.
    const article = await blog.createArticle(
      articleBody("uses-media", {
        cover: { url: stored.url, alt: "jar" },
        content: blogArticleUpsertSchema.shape.content.parse({
          kind: "document",
          sections: [{ blocks: [{ type: "image", src: stored.url, alt: "jar" }] }],
        }),
      }),
      author,
    );
    await expect(library.remove(doc.id)).rejects.toMatchObject({ status: 409 });

    // Once the referencing article is gone, the file is deletable.
    await blog.deleteArticle(article.id);
    await expect(library.remove(doc.id)).resolves.toEqual({ deleted: true });
    await expect(library.getById(doc.id)).rejects.toMatchObject({ status: 404 });
  });

  it("backfills library entries for files already on disk", async () => {
    const dir = join(tmpdir(), `annaadhya-media-test-${Date.now()}`);
    const folder = join(dir, "annaadhya", "backfill");
    await mkdir(folder, { recursive: true });
    const fileRel = "annaadhya/backfill/old-photo.png";
    await writeFile(join(folder, "old-photo.png"), pngBuffer(800, 600));
    process.env.MEDIA_STORAGE_DIR = dir;
    try {
      const listed = await library.list({});
      const backfilled = listed.find((m) => m.storagePath === fileRel);
      expect(backfilled).toBeTruthy();
      expect(backfilled?.width).toBe(800);
      expect(backfilled?.height).toBe(600);
    } finally {
      delete process.env.MEDIA_STORAGE_DIR;
      await rm(dir, { recursive: true, force: true });
      // Remove the backfilled doc so other tests see a clean collection.
      const items = await db.list<MediaItemDocLike>(COLLECTIONS.mediaItems);
      for (const item of items.filter((m) => m.storagePath === fileRel)) {
        await db.delete(COLLECTIONS.mediaItems, item.id);
      }
    }
  });
});

type MediaItemDocLike = { id: string; storagePath: string };
