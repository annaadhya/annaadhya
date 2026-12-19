/**
 * Blog / Journal DTOs — Zod contracts for the admin blog manager and the public
 * journal read surface.
 *
 * Content reuses the CMS document block system (cmsSectionSchema) so articles
 * render through the same structured-block pipeline as CMS pages: no HTML is
 * accepted or rendered, inline markup is the shared **bold** / *italic* /
 * [label](href) tokenizer. Heading levels are 2-4 — H1 is the article title
 * itself, never a block.
 */
import { z } from "zod";
import { cmsSectionSchema } from "./admin";

const blogSlug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers and single dashes")
  .max(96);

const blogUrl = z
  .string()
  .trim()
  .max(600)
  .refine((v) => /^https?:\/\/.+/i.test(v) || v.startsWith("/"), "Image URL must be absolute (https://…) or a site-rooted path (/…)");

/** Article body — the document flavour of the CMS page content (no FAQ kind). */
export const blogContentSchema = z.object({
  kind: z.literal("document").default("document"),
  lede: z.string().trim().max(600).optional(),
  sections: z.array(cmsSectionSchema).max(30).default([]),
});
export type BlogContentDto = z.infer<typeof blogContentSchema>;

export const blogArticleUpsertSchema = z.object({
  title: z.string().trim().min(2).max(160),
  slug: blogSlug,
  subtitle: z.string().trim().max(300).optional(),
  cover: z
    .object({
      url: blogUrl,
      alt: z.string().trim().max(500).optional(),
      caption: z.string().trim().max(500).optional(),
    })
    .optional(),
  content: blogContentSchema,
  /** Display author. Defaults to the saving admin's name when omitted. */
  authorName: z.string().trim().max(120).optional(),
  /** References a blog category; the service validates existence. */
  categoryId: z.string().trim().max(64).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  status: z.enum(["draft", "published", "scheduled"]).default("draft"),
  /** Epoch millis — required when status is "scheduled" (validated in the service). */
  publishAt: z.number().int().positive().optional(),
  featured: z.boolean().optional(),
  seo: z
    .object({
      title: z.string().trim().max(180).optional(),
      description: z.string().trim().max(320).optional(),
      focusKeyword: z.string().trim().max(120).optional(),
      canonicalUrl: z.string().trim().max(500).optional(),
      ogTitle: z.string().trim().max(180).optional(),
      ogDescription: z.string().trim().max(320).optional(),
      ogImage: blogUrl.optional(),
    })
    .optional(),
});
export type BlogArticleUpsertDto = z.infer<typeof blogArticleUpsertSchema>;

/** Quick status change (publish / unpublish / schedule) from the dashboard or editor. */
export const blogArticleStatusSchema = z.object({
  status: z.enum(["draft", "published", "scheduled"]),
  publishAt: z.number().int().positive().optional(),
});
export type BlogArticleStatusDto = z.infer<typeof blogArticleStatusSchema>;

export const blogCategoryUpsertSchema = z.object({
  name: z.string().trim().min(2).max(80),
  /** Derived from the name when omitted (create only — edits keep the stored slug editable). */
  slug: blogSlug.optional(),
  description: z.string().trim().max(400).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});
export type BlogCategoryUpsertDto = z.infer<typeof blogCategoryUpsertSchema>;

/** Media library alt-text patch (path/file info are immutable after upload). */
export const mediaItemUpdateSchema = z.object({
  alt: z.string().trim().max(500).optional(),
});
export type MediaItemUpdateDto = z.infer<typeof mediaItemUpdateSchema>;
