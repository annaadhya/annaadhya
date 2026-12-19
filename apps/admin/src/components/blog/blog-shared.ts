/**
 * Blog editor shared helpers — client-side mirrors of the server contract
 * (packages/contracts/src/dto/blog.ts). maxlengths, slug rules and the
 * publish/schedule requirements are kept in lockstep with the API's zod
 * schema so the editor's honest inline errors match the server's 422s.
 */
import type { BlogArticleDoc, BlogStatus, CmsPageContent } from "@/lib/types";
import { SLUG_RE } from "@/components/pages/page-shared";

export const BLOG_URL_BASE = "/blog";

/** Client mirror of blogArticleUpsertSchema limits. */
export const BLOG_LIMITS = {
  title: 160,
  subtitle: 300,
  author: 120,
  tags: 12,
  tag: 40,
  coverAlt: 500,
  coverCaption: 500,
  seoTitle: 180,
  seoDescription: 320,
  focusKeyword: 120,
  canonicalUrl: 500,
  ogTitle: 180,
  ogDescription: 320,
} as const;

export function emptyArticleContent(): CmsPageContent {
  return { kind: "document", lede: "", sections: [{ blocks: [] }] };
}

export function articleHasBlocks(content: CmsPageContent): boolean {
  if (content.kind !== "document") return false;
  return content.sections.some((s) => (s.blocks ?? []).length > 0);
}

export function slugifyTitle(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 96) || "article"
  );
}

/** Scheduled articles whose time already passed show as "due" (the API sweeper
 *  will flip them within a minute; public reads already treat them as live). */
export function scheduleDue(article: Pick<BlogArticleDoc, "status" | "publishAt">): boolean {
  return article.status === "scheduled" && typeof article.publishAt === "number" && article.publishAt <= Date.now();
}

export function formatSchedule(publishAt: number | undefined): string {
  if (!publishAt) return "—";
  return new Date(publishAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Public storefront URL for an article (best-effort — admin host may differ). */
export function storefrontUrl(slug: string): string {
  if (typeof window === "undefined") return `${BLOG_URL_BASE}/${slug}`;
  const host = window.location.host.replace(/^admin\./, "");
  return `${window.location.protocol}//${host}${BLOG_URL_BASE}/${slug}`;
}

/** Client-side mirror of the server's upsert validation — plain checks, honest messages. */
export function validateArticle(input: {
  title: string;
  slug: string;
  subtitle: string;
  status: BlogStatus;
  publishAtMs: number | null;
  content: CmsPageContent;
  tags: string[];
  coverUrl: string;
  seo: { title: string; description: string; focusKeyword: string; canonicalUrl: string; ogTitle: string; ogDescription: string; ogImage: string };
}): string[] {
  const errors: string[] = [];
  if (input.title.trim().length < 2) errors.push("Title must be at least 2 characters.");
  if (input.title.trim().length > BLOG_LIMITS.title) errors.push(`Title must be at most ${BLOG_LIMITS.title} characters.`);
  if (!SLUG_RE.test(input.slug.trim())) {
    errors.push("Slug must be lowercase letters, numbers and single dashes (e.g. forest-honey-guide).");
  }
  if (input.subtitle.trim().length > BLOG_LIMITS.subtitle) errors.push(`Subtitle must be at most ${BLOG_LIMITS.subtitle} characters.`);
  if (input.coverUrl.trim() && !(/^https?:\/\/.+/i.test(input.coverUrl.trim()) || input.coverUrl.trim().startsWith("/"))) {
    errors.push("Cover image URL must be absolute (https://…) or a site-rooted path (/…).");
  }
  if (input.tags.length > BLOG_LIMITS.tags) errors.push(`At most ${BLOG_LIMITS.tags} tags are allowed.`);
  if (input.status === "scheduled" && input.publishAtMs == null) {
    errors.push("Scheduling requires a publication date and time.");
  }
  if (input.status === "published" && !articleHasBlocks(input.content)) {
    errors.push("Publishing requires at least one content block. Save as a draft instead.");
  }
  if (input.seo.title.length > BLOG_LIMITS.seoTitle) errors.push(`SEO title must be at most ${BLOG_LIMITS.seoTitle} characters.`);
  if (input.seo.description.length > BLOG_LIMITS.seoDescription) errors.push(`SEO description must be at most ${BLOG_LIMITS.seoDescription} characters.`);
  if (input.seo.canonicalUrl.trim() && !/^https?:\/\/.+/i.test(input.seo.canonicalUrl.trim())) {
    errors.push("Canonical URL must be an absolute http(s) URL.");
  }
  if (input.seo.ogImage.trim() && !(/^https?:\/\/.+/i.test(input.seo.ogImage.trim()) || input.seo.ogImage.trim().startsWith("/"))) {
    errors.push("Social image URL must be absolute (https://…) or a site-rooted path (/…).");
  }
  return errors;
}

/** Parse the comma-separated tag input into clean, capped tags. */
export function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, BLOG_LIMITS.tags);
}
