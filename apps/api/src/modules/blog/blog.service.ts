/**
 * Blog / Journal service — admin-managed editorial articles + categories for the
 * storefront journal, persisted in the platform's data layer (Firestore in
 * production, in-memory in mock mode) via the same DataClient contract as every
 * other module.
 *
 * Behaviour rules:
 *  - Only `published` articles (and scheduled articles whose publishAt has
 *    passed) are ever served publicly. Drafts and future-scheduled posts are
 *    public 404s and never appear in public lists or the sitemap feed.
 *  - Scheduled publishing does not depend on anyone being logged in: a boot
 *    sweeper formalizes due scheduled articles into `published` every minute
 *    (and public reads treat due-scheduled posts as live in the meantime, so
 *    the go-live instant is exact even between sweeps).
 *  - Slugs are unique across ALL articles (drafts included) — the service scans
 *    the collection on every create/update; the collection stays small (an
 *    editorial blog is hundreds of docs, not millions).
 *  - Article content is structured CMS blocks (the same CmsSection[] pipeline
 *    the Pages module uses) — never raw HTML.
 *  - Every mutation nudges the storefront's on-demand revalidation (tags
 *    ["cms","blog"]) so publishing/unpublishing lands within seconds; the
 *    storefront's 60s ISR window remains the safety net.
 */
import { Inject, Injectable } from "@nestjs/common";
import { randomBytes } from "node:crypto";
import {
  COLLECTIONS,
  type AuthPrincipal,
  type BlogArticleDoc,
  type BlogArticleUpsertDto,
  type BlogCategoryDoc,
  type BlogCategoryUpsertDto,
  type BlogHomeData,
  type BlogPostListResult,
  type BlogStatus,
  type CmsDocumentBlock,
  type PageContent,
  type PublicBlogArticle,
  type PublicBlogCategory,
  type PublicBlogPost,
} from "@annaadhya/contracts";
import { conflict, notFound, validationFailed, type DataClient } from "@annaadhya/data-core";
import { DATA_CLIENT } from "../../data/data.module";
import { pushRevalidate } from "../content/revalidate";

const POST_ID_PREFIX = "post_";
const CATEGORY_ID_PREFIX = "blogcat_";

/** The editorial categories shipped on first use (admin can rename/reorder/delete). */
const DEFAULT_CATEGORIES: { slug: string; name: string }[] = [
  { slug: "honey-and-its-benefits", name: "Honey & Its Benefits" },
  { slug: "kesar-saffron", name: "Kesar & Saffron" },
  { slug: "dry-fruits-nutrition", name: "Dry Fruits & Nutrition" },
  { slug: "health-wellness", name: "Health & Wellness" },
  { slug: "food-recipes", name: "Food & Recipes" },
  { slug: "traditional-indian-knowledge", name: "Traditional Indian Knowledge" },
  { slug: "buying-guides", name: "Buying Guides" },
];

/* ------------------------------- text helpers ------------------------------- */

/** Strip the shared inline markup (**bold**, *italic*, [label](href)) to plain text. */
function inlineToText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1");
}

function blockText(block: CmsDocumentBlock): string {
  switch (block.type) {
    case "heading":
    case "paragraph":
      return inlineToText(block.text);
    case "list":
      return block.items.map((i) => `${i.title ? inlineToText(i.title) : ""} ${inlineToText(i.text)}`).join(" ");
    case "cards":
      return block.items.map((c) => `${inlineToText(c.title)} ${inlineToText(c.text)}`).join(" ");
    case "note":
      return `${block.title ? inlineToText(block.title) : ""} ${inlineToText(block.text)}`;
    case "table":
      return [...block.head, ...block.rows.flat(), block.footnote ? inlineToText(block.footnote) : ""].join(" ");
    case "steps":
      return [inlineToText(block.title), inlineToText(block.intro), ...block.items.map((s) => `${inlineToText(s.label)} ${inlineToText(s.text)}`)].join(" ");
    case "banner":
      return `${inlineToText(block.title)} ${inlineToText(block.text)}`;
    case "quote":
      return `${inlineToText(block.text)} ${block.attribution ?? ""}`;
    case "image":
      return [inlineToText(block.alt), block.caption ? inlineToText(block.caption) : ""].join(" ");
    case "cta":
      return `${block.label} ${block.note ? inlineToText(block.note) : ""}`;
    default:
      return "";
  }
}

function contentText(content: PageContent): string {
  if (content.kind !== "document") return "";
  return [
    content.lede ? inlineToText(content.lede) : "",
    ...content.sections.flatMap((s) => [s.title ?? "", s.eyebrow ?? "", ...s.blocks.map(blockText)]),
  ].join(" ");
}

/** Search haystack: everything a public search should match, lowercased. */
function buildSearchText(input: {
  title: string;
  subtitle?: string;
  tags: string[];
  content: PageContent;
  authorName: string;
}): string {
  return [input.title, input.subtitle ?? "", input.tags.join(" "), contentText(input.content), input.authorName]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Reading time at 220 wpm (long-form food/wellness pace), minimum 1 minute. */
function readingMinutes(searchText: string): number {
  const words = searchText.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 96) || "category"
  );
}

/** Card blurb: the subtitle when present, else the first paragraph/lede line. */
function deriveExcerpt(doc: BlogArticleDoc): string | undefined {
  if (doc.subtitle && doc.subtitle.trim()) return doc.subtitle.trim();
  if (doc.content.kind !== "document") return undefined;
  const firstParagraph = doc.content.sections.flatMap((s) => s.blocks).find((b) => b.type === "paragraph");
  if (firstParagraph && firstParagraph.type === "paragraph") {
    const text = inlineToText(firstParagraph.text).replace(/\s+/g, " ").trim();
    if (text) return text.length > 180 ? `${text.slice(0, 177)}…` : text;
  }
  if (doc.content.lede) {
    const text = inlineToText(doc.content.lede).replace(/\s+/g, " ").trim();
    if (text) return text.length > 180 ? `${text.slice(0, 177)}…` : text;
  }
  return undefined;
}

/** Is this article publicly visible right now? (Due-scheduled posts are live.) */
export function isPubliclyVisible(doc: BlogArticleDoc, now = Date.now()): boolean {
  if (doc.status === "published") return true;
  return doc.status === "scheduled" && typeof doc.publishAt === "number" && doc.publishAt <= now;
}

function toPublicPost(doc: BlogArticleDoc, category?: BlogCategoryDoc): PublicBlogPost {
  return {
    slug: doc.slug,
    title: doc.title,
    ...(doc.subtitle ? { subtitle: doc.subtitle } : {}),
    excerpt: deriveExcerpt(doc),
    ...(doc.cover ? { cover: doc.cover } : {}),
    authorName: doc.authorName,
    ...(doc.categoryId ? { categoryId: doc.categoryId } : {}),
    ...(category ? { categoryName: category.name, categorySlug: category.slug } : {}),
    tags: doc.tags,
    publishedAt: doc.publishAt ?? doc.publishedAt ?? doc.updatedAt,
    updatedAt: doc.updatedAt,
    readingMinutes: doc.readingMinutes,
    featured: doc.featured === true,
    views: doc.views,
  };
}

@Injectable()
export class BlogService {
  constructor(@Inject(DATA_CLIENT) private readonly data: DataClient) {}

  /* ------------------------------ categories ------------------------------ */

  /** Seed the shipped editorial categories on first read (idempotent: existing
   *  docs — including admin-renamed ones — are never touched). */
  async ensureDefaultCategories(): Promise<void> {
    for (const def of DEFAULT_CATEGORIES) {
      const id = `${CATEGORY_ID_PREFIX}${def.slug}`;
      const existing = await this.data.get<BlogCategoryDoc>(COLLECTIONS.blogCategories, id);
      if (existing) continue;
      const now = Date.now();
      await this.data.set(
        COLLECTIONS.blogCategories,
        id,
        {
          id,
          slug: def.slug,
          name: def.name,
          sortOrder: DEFAULT_CATEGORIES.findIndex((c) => c.slug === def.slug),
          createdAt: now,
          updatedAt: now,
          isDemo: false,
        },
        { isDemo: false },
      );
    }
  }

  async listCategories(): Promise<BlogCategoryDoc[]> {
    await this.ensureDefaultCategories();
    const rows = await this.data.list<BlogCategoryDoc>(COLLECTIONS.blogCategories);
    return rows.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  }

  private async categoryMap(): Promise<Map<string, BlogCategoryDoc>> {
    const rows = await this.data.list<BlogCategoryDoc>(COLLECTIONS.blogCategories);
    return new Map(rows.map((c) => [c.id, c]));
  }

  async createCategory(dto: BlogCategoryUpsertDto): Promise<BlogCategoryDoc> {
    await this.ensureDefaultCategories();
    const slug = dto.slug ?? slugifyName(dto.name);
    const existing = await this.listCategories();
    if (existing.some((c) => c.slug === slug)) {
      throw conflict(`A blog category with slug "${slug}" already exists`);
    }
    const now = Date.now();
    const doc: BlogCategoryDoc = {
      id: `${CATEGORY_ID_PREFIX}${slug}-${randomBytes(3).toString("hex")}`,
      slug,
      name: dto.name,
      ...(dto.description ? { description: dto.description } : {}),
      sortOrder: dto.sortOrder ?? existing.length,
      createdAt: now,
      updatedAt: now,
      isDemo: false,
    };
    await this.data.set(COLLECTIONS.blogCategories, doc.id, doc, { isDemo: false });
    await this.nudge(["/blog"]);
    return doc;
  }

  async updateCategory(id: string, dto: BlogCategoryUpsertDto): Promise<BlogCategoryDoc> {
    const existing = await this.data.get<BlogCategoryDoc>(COLLECTIONS.blogCategories, id);
    if (!existing) throw notFound("Blog category not found");
    // Renaming keeps the existing slug unless the admin explicitly changes it —
    // category slugs are public URLs (/blog/category/{slug}).
    const slug = dto.slug ?? existing.slug;
    if (slug !== existing.slug) {
      const all = await this.listCategories();
      if (all.some((c) => c.id !== id && c.slug === slug)) {
        throw conflict(`A blog category with slug "${slug}" already exists`);
      }
    }
    const doc: BlogCategoryDoc = {
      ...existing,
      slug,
      name: dto.name,
      ...(dto.description ? { description: dto.description } : {}),
      ...(dto.sortOrder != null ? { sortOrder: dto.sortOrder } : {}),
      updatedAt: Date.now(),
    };
    await this.data.set(COLLECTIONS.blogCategories, id, doc, { isDemo: existing.isDemo });
    await this.nudge(["/blog"]);
    return doc;
  }

  /** Deleting a category that still has articles would orphan them — refuse with
   *  a count so the admin can reassign first. */
  async deleteCategory(id: string): Promise<void> {
    const existing = await this.data.get<BlogCategoryDoc>(COLLECTIONS.blogCategories, id);
    if (!existing) throw notFound("Blog category not found");
    const articles = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles, {
      where: [{ field: "categoryId", op: "==", value: id }],
    });
    if (articles.length > 0) {
      throw conflict(
        `${articles.length} article${articles.length === 1 ? "" : "s"} still use${articles.length === 1 ? "s" : ""} this category — move them to another category first.`,
      );
    }
    await this.data.delete(COLLECTIONS.blogCategories, id);
    await this.nudge(["/blog"]);
  }

  /* -------------------------------- articles ------------------------------- */

  private async allArticles(): Promise<BlogArticleDoc[]> {
    const rows = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles);
    // Deterministic order: most recently updated first, stable even when a
    // batch of articles shares the same millisecond.
    return rows.sort((a, b) => b.updatedAt - a.updatedAt || b.createdAt - a.createdAt || b.slug.localeCompare(a.slug));
  }

  private async assertSlugFree(slug: string, excludeId?: string): Promise<void> {
    const clash = (await this.allArticles()).find((a) => a.slug === slug && a.id !== excludeId);
    if (clash) throw conflict(`An article with slug "${slug}" already exists`);
  }

  private async assertCategory(categoryId?: string): Promise<void> {
    if (!categoryId) return;
    const category = await this.data.get<BlogCategoryDoc>(COLLECTIONS.blogCategories, categoryId);
    if (!category) throw validationFailed("Selected blog category no longer exists — pick another one.");
  }

  private async articleDocFromDto(
    dto: BlogArticleUpsertDto,
    actor: AuthPrincipal,
    existing?: BlogArticleDoc,
  ): Promise<BlogArticleDoc> {
    const now = Date.now();
    const status = dto.status;
    if (status === "scheduled" && dto.publishAt == null) {
      throw validationFailed("Scheduling requires a publication date and time.");
    }
    if (status === "published" && dto.content.kind === "document") {
      const hasBlocks = dto.content.sections.some((s) => s.blocks.length > 0);
      if (!hasBlocks) throw validationFailed("Publishing requires at least one content block. Save as a draft instead.");
    }
    const authorName = dto.authorName?.trim() || actor.displayName || "Annaadhya Editorial";
    const searchText = buildSearchText({
      title: dto.title,
      subtitle: dto.subtitle,
      tags: dto.tags,
      content: dto.content,
      authorName,
    });
    const doc: BlogArticleDoc = {
      ...(existing ?? { id: `${POST_ID_PREFIX}${randomBytes(6).toString("hex")}`, createdAt: now, views: 0, isDemo: false }),
      slug: dto.slug,
      title: dto.title,
      ...(dto.subtitle ? { subtitle: dto.subtitle } : {}),
      ...(dto.cover ? { cover: dto.cover } : {}),
      content: dto.content,
      authorName,
      ...(dto.categoryId ? { categoryId: dto.categoryId } : {}),
      tags: dto.tags,
      status,
      // Scheduled keeps its planned timestamp; publishing "in the past" honours
      // the chosen date as the public publication date.
      ...(status === "scheduled" && dto.publishAt != null ? { publishAt: dto.publishAt } : {}),
      ...(status === "published" && dto.publishAt != null ? { publishAt: dto.publishAt } : {}),
      ...(status === "published" ? { publishedAt: existing?.publishedAt ?? dto.publishAt ?? now } : {}),
      ...(dto.featured != null ? { featured: dto.featured } : existing?.featured != null ? { featured: existing.featured } : {}),
      readingMinutes: readingMinutes(searchText),
      views: existing?.views ?? 0,
      searchText,
      ...(dto.seo ? { seo: dto.seo } : existing?.seo ? { seo: existing.seo } : {}),
      updatedByName: actor.displayName,
      updatedAt: now,
    };
    return doc;
  }

  async createArticle(dto: BlogArticleUpsertDto, actor: AuthPrincipal): Promise<BlogArticleDoc> {
    await this.assertSlugFree(dto.slug);
    await this.assertCategory(dto.categoryId);
    const doc = await this.articleDocFromDto(dto, actor);
    await this.data.set(COLLECTIONS.blogArticles, doc.id, doc, { isDemo: false });
    await this.notifyStorefront(doc);
    return doc;
  }

  async updateArticle(id: string, dto: BlogArticleUpsertDto, actor: AuthPrincipal): Promise<BlogArticleDoc> {
    const existing = await this.getArticleById(id);
    await this.assertSlugFree(dto.slug, id);
    await this.assertCategory(dto.categoryId);
    const doc = await this.articleDocFromDto(dto, actor, existing);
    await this.data.set(COLLECTIONS.blogArticles, id, doc, { isDemo: existing.isDemo });
    await this.notifyStorefront(doc);
    return doc;
  }

  async getArticleById(id: string): Promise<BlogArticleDoc> {
    const doc = await this.data.get<BlogArticleDoc>(COLLECTIONS.blogArticles, id);
    if (!doc) throw notFound("Article not found");
    return doc;
  }

  /** Quick publish / unpublish / reschedule from the dashboard or editor. */
  async setArticleStatus(id: string, status: BlogStatus, publishAt: number | undefined, actor: AuthPrincipal): Promise<BlogArticleDoc> {
    const existing = await this.getArticleById(id);
    if (status === "scheduled" && publishAt == null && existing.publishAt == null) {
      throw validationFailed("Scheduling requires a publication date and time.");
    }
    if (status === "published" && existing.status !== "published" && existing.content.kind === "document") {
      const hasBlocks = existing.content.sections.some((s) => s.blocks.length > 0);
      if (!hasBlocks) throw validationFailed("Publishing requires at least one content block.");
    }
    const now = Date.now();
    const effectivePublishAt = status === "scheduled" ? (publishAt ?? existing.publishAt) : publishAt;
    const doc: BlogArticleDoc = {
      ...existing,
      status,
      ...(effectivePublishAt != null ? { publishAt: effectivePublishAt } : {}),
      ...(status === "published" ? { publishedAt: existing.publishedAt ?? effectivePublishAt ?? now } : {}),
      updatedByName: actor.displayName,
      updatedAt: now,
    };
    await this.data.set(COLLECTIONS.blogArticles, id, doc, { isDemo: existing.isDemo });
    await this.notifyStorefront(doc);
    return doc;
  }

  /** Duplicate as a fresh draft: "(Copy)" title, unique slug, zeroed views. */
  async duplicateArticle(id: string, actor: AuthPrincipal): Promise<BlogArticleDoc> {
    const existing = await this.getArticleById(id);
    const baseSlug = `${existing.slug}-copy`.slice(0, 96);
    let slug = baseSlug;
    let n = 2;
    const taken = new Set((await this.allArticles()).map((a) => a.slug));
    while (taken.has(slug)) {
      slug = `${baseSlug.slice(0, 94)}-${n}`;
      n += 1;
    }
    const now = Date.now();
    const doc: BlogArticleDoc = {
      ...existing,
      id: `${POST_ID_PREFIX}${randomBytes(6).toString("hex")}`,
      createdAt: now,
      updatedAt: now,
      slug,
      title: `${existing.title} (Copy)`.slice(0, 160),
      status: "draft",
      ...(existing.publishAt != null ? {} : {}),
      views: 0,
      updatedByName: actor.displayName,
    };
    // Drafts carry no live timestamps.
    delete (doc as Partial<BlogArticleDoc>).publishedAt;
    delete (doc as Partial<BlogArticleDoc>).publishAt;
    await this.data.set(COLLECTIONS.blogArticles, doc.id, doc, { isDemo: false });
    return doc;
  }

  async deleteArticle(id: string): Promise<void> {
    const existing = await this.getArticleById(id);
    await this.data.delete(COLLECTIONS.blogArticles, id);
    await this.notifyStorefront(existing);
  }

  /** Admin dashboard list — every lifecycle status, filterable, sorted, paged. */
  async listArticlesAdmin(opts: {
    search?: string;
    status?: BlogStatus | "all";
    categoryId?: string;
    sort?: "recent" | "oldest" | "views" | "title";
    page?: number;
    pageSize?: number;
  }): Promise<BlogPostListResult & { docs: BlogArticleDoc[] }> {
    let rows = await this.allArticles();
    const search = opts.search?.trim().toLowerCase();
    if (search) rows = rows.filter((r) => r.searchText.includes(search));
    if (opts.status && opts.status !== "all") rows = rows.filter((r) => r.status === opts.status);
    if (opts.categoryId) rows = rows.filter((r) => r.categoryId === opts.categoryId);
    switch (opts.sort) {
      case "oldest":
        rows.sort((a, b) => a.updatedAt - b.updatedAt);
        break;
      case "views":
        rows.sort((a, b) => b.views - a.views);
        break;
      case "title":
        rows.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        break; // allArticles already sorts updatedAt desc
    }
    const total = rows.length;
    const pageSize = Math.min(Math.max(opts.pageSize ?? 12, 1), 50);
    const page = Math.max(opts.page ?? 1, 1);
    const start = (page - 1) * pageSize;
    const docs = rows.slice(start, start + pageSize);
    const categories = await this.categoryMap();
    return {
      items: docs.map((d) => toPublicPost(d, d.categoryId ? categories.get(d.categoryId) : undefined)),
      docs,
      total,
      page,
      pageSize,
      hasMore: start + pageSize < total,
    };
  }

  /** Dashboard metric tiles. */
  async stats(): Promise<{ total: number; published: number; draft: number; scheduled: number; featured: number }> {
    const rows = await this.allArticles();
    return {
      total: rows.length,
      published: rows.filter((r) => isPubliclyVisible(r)).length,
      draft: rows.filter((r) => r.status === "draft").length,
      scheduled: rows.filter((r) => r.status === "scheduled").length,
      featured: rows.filter((r) => r.featured === true && r.status === "published").length,
    };
  }

  /* --------------------------------- public -------------------------------- */

  /** Published + due-scheduled rows, newest-publication first. */
  private async publicRows(now = Date.now()): Promise<BlogArticleDoc[]> {
    const published = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles, {
      where: [{ field: "status", op: "==", value: "published" }],
    });
    // Due-scheduled posts are publicly visible the moment their time arrives —
    // include them without waiting for the sweeper to formalize the status.
    const scheduled = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles, {
      where: [{ field: "status", op: "==", value: "scheduled" }],
    });
    return [...published, ...scheduled.filter((s) => isPubliclyVisible(s, now))].sort(
      (a, b) =>
        (b.publishAt ?? b.publishedAt ?? b.updatedAt) - (a.publishAt ?? a.publishedAt ?? a.updatedAt) ||
        b.createdAt - a.createdAt ||
        b.slug.localeCompare(a.slug),
    );
  }

  /** Public listing: search + category + tag filters, newest first, paged. */
  async listPublicPosts(opts: {
    search?: string;
    categorySlug?: string;
    tag?: string;
    sort?: "newest" | "oldest" | "popular";
    page?: number;
    pageSize?: number;
  }): Promise<BlogPostListResult> {
    let rows = await this.publicRows();
    const categories = await this.categoryMap();
    if (opts.categorySlug) {
      const category = [...categories.values()].find((c) => c.slug === opts.categorySlug);
      rows = category ? rows.filter((r) => r.categoryId === category.id) : [];
    }
    if (opts.tag) {
      const tag = opts.tag.trim().toLowerCase();
      rows = rows.filter((r) => r.tags.some((t) => t.toLowerCase() === tag));
    }
    if (opts.search?.trim()) {
      const search = opts.search.trim().toLowerCase();
      rows = rows.filter((r) => r.searchText.includes(search));
    }
    if (opts.sort === "popular") {
      rows = [...rows].sort((a, b) => b.views - a.views || b.updatedAt - a.updatedAt || b.slug.localeCompare(a.slug));
    } else if (opts.sort === "oldest") {
      rows = [...rows].sort((a, b) => (a.publishAt ?? a.publishedAt ?? a.updatedAt) - (b.publishAt ?? b.publishedAt ?? b.updatedAt));
    }
    const total = rows.length;
    const pageSize = Math.min(Math.max(opts.pageSize ?? 9, 1), 24);
    const page = Math.max(opts.page ?? 1, 1);
    const start = (page - 1) * pageSize;
    return {
      items: rows.slice(start, start + pageSize).map((d) => toPublicPost(d, d.categoryId ? categories.get(d.categoryId) : undefined)),
      total,
      page,
      pageSize,
      hasMore: start + pageSize < total,
    };
  }

  /** One roundtrip for the journal homepage: hero/featured + latest + popular + categories. */
  async homeData(): Promise<BlogHomeData> {
    await this.ensureDefaultCategories();
    const rows = await this.publicRows();
    const categories = await this.categoryMap();
    const toPost = (d: BlogArticleDoc) => toPublicPost(d, d.categoryId ? categories.get(d.categoryId) : undefined);
    const featured = rows.find((r) => r.featured === true) ?? null;
    const popular = [...rows]
      .filter((r) => r.views > 0 && r.id !== featured?.id)
      .sort((a, b) => b.views - a.views || b.updatedAt - a.updatedAt)
      .slice(0, 4)
      .map(toPost);
    const counts = new Map<string, number>();
    for (const r of rows) if (r.categoryId) counts.set(r.categoryId, (counts.get(r.categoryId) ?? 0) + 1);
    const categoryList: PublicBlogCategory[] = [...categories.values()]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((c) => ({ id: c.id, slug: c.slug, name: c.name, ...(c.description ? { description: c.description } : {}), articleCount: counts.get(c.id) ?? 0 }));
    return {
      featured: featured ? toPost(featured) : null,
      latest: rows.filter((r) => r.id !== featured?.id).slice(0, 9).map(toPost),
      popular,
      categories: categoryList,
      totalPublished: rows.length,
    };
  }

  /** Public categories with published-article counts (journal browse chips). */
  async listPublicCategories(): Promise<PublicBlogCategory[]> {
    const [all, rows] = await Promise.all([this.listCategories(), this.publicRows()]);
    const counts = new Map<string, number>();
    for (const r of rows) if (r.categoryId) counts.set(r.categoryId, (counts.get(r.categoryId) ?? 0) + 1);
    return all.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      ...(c.description ? { description: c.description } : {}),
      articleCount: counts.get(c.id) ?? 0,
    }));
  }

  /** Public article read: published or due-scheduled only, with related + prev/next. */
  async getPublicArticle(slug: string): Promise<
    PublicBlogArticle & {
      related: PublicBlogPost[];
      older: PublicBlogPost | null;
      newer: PublicBlogPost | null;
    }
  > {
    const rows = await this.publicRows();
    const doc = rows.find((r) => r.slug === slug);
    if (!doc) throw notFound("Article not found");
    const categories = await this.categoryMap();
    const categoryOf = (d: BlogArticleDoc) => (d.categoryId ? categories.get(d.categoryId) : undefined);
    const index = rows.findIndex((r) => r.id === doc.id);
    // rows are newest-first: "newer" is the post published after this one, "older" the one before.
    const newer = index > 0 ? toPublicPost(rows[index - 1], categoryOf(rows[index - 1])) : null;
    const older = index >= 0 && index < rows.length - 1 ? toPublicPost(rows[index + 1], categoryOf(rows[index + 1])) : null;
    const sameCategory = rows.filter((r) => r.id !== doc.id && r.categoryId && r.categoryId === doc.categoryId);
    const others = rows.filter((r) => r.id !== doc.id && (!r.categoryId || r.categoryId !== doc.categoryId));
    const related = [...sameCategory, ...others].slice(0, 3).map((r) => toPublicPost(r, categoryOf(r)));
    return {
      ...toPublicPost(doc, categoryOf(doc)),
      content: doc.content,
      ...(doc.seo ? { seo: doc.seo } : {}),
      related,
      older,
      newer,
    };
  }

  /** View ping from the article page — read-modify-write increment (view counts
   *  are display analytics; a rare lost increment under a write race is fine). */
  async recordView(slug: string): Promise<{ recorded: boolean }> {
    const rows = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles, {
      where: [{ field: "slug", op: "==", value: slug }],
    });
    const target = rows[0];
    if (!target || !isPubliclyVisible(target)) return { recorded: false };
    await this.data.update(COLLECTIONS.blogArticles, target.id, { views: (target.views ?? 0) + 1 });
    return { recorded: true };
  }

  /* --------------------------- scheduled publishing -------------------------- */

  /** Boot sweeper entry: formalize due scheduled articles into `published`.
   *  Runs every minute without any admin being logged in. Returns the count. */
  async publishDueScheduled(now = Date.now()): Promise<number> {
    const due = await this.data.list<BlogArticleDoc>(COLLECTIONS.blogArticles, {
      where: [{ field: "status", op: "==", value: "scheduled" }],
    });
    let flipped = 0;
    for (const doc of due) {
      if (typeof doc.publishAt !== "number" || doc.publishAt > now) continue;
      const updated: BlogArticleDoc = {
        ...doc,
        status: "published",
        publishedAt: doc.publishedAt ?? doc.publishAt,
        updatedAt: now,
        updatedByName: "Scheduled publish",
      };
      await this.data.set(COLLECTIONS.blogArticles, doc.id, updated, { isDemo: doc.isDemo });
      await this.notifyStorefront(updated);
      flipped += 1;
    }
    return flipped;
  }

  /* --------------------------------- private -------------------------------- */

  /** Fire-and-forget storefront cache nudge — a failed push only means the ISR
   *  window (60s) serves the previous snapshot; it must never fail the save. */
  private async notifyStorefront(doc: BlogArticleDoc): Promise<void> {
    const paths = new Set<string>(["/", "/blog"]);
    if (isPubliclyVisible(doc)) {
      paths.add(`/blog/${doc.slug}`);
      if (doc.categoryId) {
        const category = await this.data.get<BlogCategoryDoc>(COLLECTIONS.blogCategories, doc.categoryId);
        if (category) paths.add(`/blog/category/${category.slug}`);
      }
    }
    await pushRevalidate({ tags: ["cms", "blog"], paths: [...paths] });
  }

  private async nudge(paths: string[]): Promise<void> {
    await pushRevalidate({ tags: ["cms", "blog"], paths });
  }
}
