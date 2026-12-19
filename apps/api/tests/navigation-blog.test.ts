/**
 * Navigation × blog integration — blog destinations in the storefront navigation
 * manager (run the real services against the in-memory provider).
 *
 * Pins the behaviours the blog nav links depend on:
 *   - kind=blog resolves publicly to /blog, kind=blogCategory to /blog/category/{slug}
 *   - saving a blogCategory link whose slug doesn't exist is a 422
 *   - renaming or deleting the blog category silently drops the public link
 *     (a dead destination never renders on the public navbar)
 *   - hand-typed /blog/category/… custom URLs obey the same honesty rule,
 *     while a plain /blog custom URL always stays live
 */
import { beforeAll, describe, expect, it } from "vitest";
import { InMemoryDataClient } from "@annaadhya/data-core";
import { navigationItemUpsertSchema, type NavigationItemUpsertDto } from "@annaadhya/contracts";
import { loadEnv, resetEnvCache } from "../src/config/env";
import { BlogService } from "../src/modules/blog/blog.service";
import { NavigationService } from "../src/modules/content/navigation.service";

process.env.NODE_ENV = "test";
process.env.DATA_PROVIDER = "memory";

let db: InMemoryDataClient;
let blog: BlogService;
let nav: NavigationService;

beforeAll(async () => {
  db = new InMemoryDataClient({ nodeEnv: "test" });
  blog = new BlogService(db);
  nav = new NavigationService(db);
  resetEnvCache();
  loadEnv();
});

function navBody(overrides: Partial<NavigationItemUpsertDto>): NavigationItemUpsertDto {
  return navigationItemUpsertSchema.parse({
    location: "header",
    label: "Journal",
    kind: "blog",
    sortOrder: 0,
    enabled: true,
    ...overrides,
  });
}

async function publicHrefs(): Promise<string[]> {
  return (await nav.listPublic()).map((i) => i.href);
}

/* ------------------------------ save + resolve ------------------------------ */

describe("Blog destinations in the navigation manager", () => {
  it("resolves kind=blog and kind=blogCategory to their public hrefs", async () => {
    // Reading the categories seeds the shipped editorial list (same first-use path as the journal).
    await blog.listCategories();

    const blogLink = await nav.create(navBody({ label: "Journal", kind: "blog" }));
    expect(blogLink.kind).toBe("blog");

    const categoryLink = await nav.create(
      navBody({ label: "Honey Journal", kind: "blogCategory", blogCategorySlug: "honey-and-its-benefits" }),
    );
    expect(categoryLink.blogCategorySlug).toBe("honey-and-its-benefits");

    const hrefs = await publicHrefs();
    expect(hrefs).toContain("/blog");
    expect(hrefs).toContain("/blog/category/honey-and-its-benefits");
  });

  it("refuses a blogCategory link whose slug does not exist (422)", async () => {
    await expect(
      nav.create(navBody({ label: "Missing", kind: "blogCategory", blogCategorySlug: "no-such-journal-slug" })),
    ).rejects.toMatchObject({ status: 422 });
    // The schema also demands a slug for the kind — the controller surfaces this as 400.
    expect(() => navBody({ label: "Missing", kind: "blogCategory" })).toThrow();
  });

  it("drops the public link when the category is renamed, restores it after the link is updated", async () => {
    const category = await blog.createCategory({ name: "Monsoon Harvests" });

    const link = await nav.create(
      navBody({ label: "Monsoon", kind: "blogCategory", blogCategorySlug: "monsoon-harvests" }),
    );
    expect(await publicHrefs()).toContain("/blog/category/monsoon-harvests");

    // Renaming the category orphans the saved slug — the public navbar drops the link.
    await blog.updateCategory(category.id, { name: "Monsoon Diaries", slug: "monsoon-diaries" });
    expect(await publicHrefs()).not.toContain("/blog/category/monsoon-harvests");
    expect(await publicHrefs()).not.toContain("/blog/category/monsoon-diaries");

    // Pointing the link at the new slug brings it back (the slug now exists again).
    await nav.update(link.id, navBody({ label: "Monsoon", kind: "blogCategory", blogCategorySlug: "monsoon-diaries" }));
    expect(await publicHrefs()).toContain("/blog/category/monsoon-diaries");
  });

  it("drops the public link when the category is deleted", async () => {
    const category = await blog.createCategory({ name: "Short-lived" });
    await nav.create(navBody({ label: "Short-lived", kind: "blogCategory", blogCategorySlug: "short-lived" }));
    expect(await publicHrefs()).toContain("/blog/category/short-lived");

    await blog.deleteCategory(category.id);
    expect(await publicHrefs()).not.toContain("/blog/category/short-lived");
  });

  it("guards hand-typed /blog/category/ custom URLs but keeps a plain /blog URL", async () => {
    const category = await blog.createCategory({ name: "Custom URL Guard" });

    await nav.create(navBody({ label: "Guard", kind: "href", href: "/blog/category/custom-url-guard" }));
    await nav.create(navBody({ label: "Journal home", kind: "href", href: "/blog" }));
    expect(await publicHrefs()).toContain("/blog/category/custom-url-guard");
    expect(await publicHrefs()).toContain("/blog");

    await blog.deleteCategory(category.id);
    const after = await publicHrefs();
    expect(after).not.toContain("/blog/category/custom-url-guard");
    expect(after).toContain("/blog");
  });
});
