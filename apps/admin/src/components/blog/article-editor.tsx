"use client";
/**
 * ArticleEditor — the shared blog article editor (create + edit).
 *
 * Layout follows the CMS page editor: sticky save bar on top, editor sections on
 * the left, live storefront preview on the right. Content is structured CMS
 * blocks (the SAME DocumentSectionsEditor the Pages editor uses) — never raw
 * HTML — with inline markup (**bold**, *italic*, [label](/href)) rendered by the
 * shared tokenizer on both sides.
 *
 * Writing-experience features:
 *  - undo/redo for the article body (Ctrl+Z / Ctrl+Shift+Z, toolbar buttons)
 *  - automatic draft saving every 8s of inactivity (draft articles only —
 *    published articles always require an explicit Save so half-typed content
 *    can never go live)
 *  - unsaved-changes indicator + sticky save/discard bar
 *  - preview pane mirrors exactly what the storefront will render
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, apiGet, apiPost, can } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiQuery, usePageTitle } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import type { BlogArticleDoc, BlogCategoryDoc, BlogStatus, CmsPageContent } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/states";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaUploader } from "@/components/products/media-uploader";
import { SerpPreview } from "@/components/products/form-fields";
import { DocumentSectionsEditor } from "@/components/pages/blocks-editor";
import { CmsPreview } from "@/components/pages/cms-preview";
import { BLOCK_LIMITS, normalizeContent } from "@/components/pages/page-shared";
import { IconChevronLeft } from "@/components/inventory/icons";
import {
  BLOG_LIMITS,
  articleHasBlocks,
  emptyArticleContent,
  formatSchedule,
  parseTags,
  slugifyTitle,
  storefrontUrl,
  validateArticle,
} from "./blog-shared";

interface EditableSeo {
  title: string;
  description: string;
  focusKeyword: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
}

const EMPTY_SEO: EditableSeo = { title: "", description: "", focusKeyword: "", canonicalUrl: "", ogTitle: "", ogDescription: "", ogImage: "" };

/** Adapt a blog article to the PageDoc shape normalizeContent expects (status
 *  "scheduled" is editor-only — the content shape itself is identical). */
function asPageDoc(doc: BlogArticleDoc): PageDocLike {
  return { ...doc, builtIn: false, pageType: "document", status: doc.status === "scheduled" ? "draft" : doc.status };
}
interface PageDocLike {
  id: string;
  slug: string;
  title: string;
  builtIn: boolean;
  pageType: "document" | "faq";
  status: "draft" | "published" | "archived";
  content: CmsPageContent;
  createdAt: number;
  updatedAt: number;
  isDemo: boolean;
}

function epochToLocalInput(ms: number | null): string {
  if (!ms) return "";
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function ArticleEditor({ mode, articleId }: { mode: "create" | "edit"; articleId?: string }) {
  const router = useRouter();
  const { principal } = useAuth();
  const toast = useToast();
  const canWrite = can(principal, "blog:write");

  /* ---------------------------------- data ---------------------------------- */
  const { data: article, loading, error, reload } = useArticle(articleId);
  const { data: categories } = useCategoriesList();

  usePageTitle(article ? `Edit — ${article.title}` : "New Article");

  /* --------------------------------- state ---------------------------------- */
  const [hydratedId, setHydratedId] = useState<string | null>(mode === "create" ? "__new__" : null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(true);
  const [subtitle, setSubtitle] = useState("");
  const [cover, setCover] = useState<{ url: string; alt: string; caption: string }>({ url: "", alt: "", caption: "" });
  const [authorName, setAuthorName] = useState(principal?.displayName ?? "");
  const [categoryId, setCategoryId] = useState("");
  const [tagsRaw, setTagsRaw] = useState("");
  const [status, setStatus] = useState<BlogStatus>("draft");
  const [publishAtInput, setPublishAtInput] = useState("");
  const [featured, setFeatured] = useState(false);
  const [content, setContent] = useState<CmsPageContent>(emptyArticleContent());
  const [seo, setSeo] = useState<EditableSeo>(EMPTY_SEO);
  const [saving, setSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[] | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<number | null>(null);
  const [autoSaving, setAutoSaving] = useState(false);

  const publishAtMs = publishAtInput ? new Date(publishAtInput).getTime() || null : null;
  const tags = useMemo(() => parseTags(tagsRaw), [tagsRaw]);

  // Snapshot-based dirty tracking. In create mode the baseline is the empty
  // form (set once on mount); in edit mode it is the hydrated document —
  // re-baselined on hydrate and after every successful save.
  const snapshotRef = useRef("");
  const snapshot = JSON.stringify([title, slug, subtitle, cover, authorName, categoryId, tags, status, publishAtMs, featured, content, seo]);
  const dirty = snapshotRef.current !== "" && snapshot !== snapshotRef.current;

  useEffect(() => {
    if (mode === "create" && snapshotRef.current === "") {
      snapshotRef.current = snapshot;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hydrate once per article identity.
  useEffect(() => {
    if (mode === "create") return;
    if (!article || article.id === hydratedId) return;
    hydrateFromDoc(article);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [article, hydratedId, mode]);

  function hydrateFromDoc(doc: BlogArticleDoc) {
    setTitle(doc.title);
    setSlug(doc.slug);
    setSlugLocked(false);
    setSubtitle(doc.subtitle ?? "");
    setCover({ url: doc.cover?.url ?? "", alt: doc.cover?.alt ?? "", caption: doc.cover?.caption ?? "" });
    setAuthorName(doc.authorName);
    setCategoryId(doc.categoryId ?? "");
    setTagsRaw(doc.tags.join(", "));
    setStatus(doc.status);
    setPublishAtInput(doc.publishAt ? epochToLocalInput(doc.publishAt) : "");
    setFeatured(doc.featured === true);
    setContent(normalizeContent(asPageDoc(doc)));
    setSeo({
      title: doc.seo?.title ?? "",
      description: doc.seo?.description ?? "",
      focusKeyword: doc.seo?.focusKeyword ?? "",
      canonicalUrl: doc.seo?.canonicalUrl ?? "",
      ogTitle: doc.seo?.ogTitle ?? "",
      ogDescription: doc.seo?.ogDescription ?? "",
      ogImage: doc.seo?.ogImage ?? "",
    });
    setHydratedId(doc.id);
    setValidationErrors(null);
    setSaveError(null);
  }

  // Auto-slug while locked (create mode, or freshly-typed titles).
  const effectiveSlug = slugLocked && mode === "create" ? slugifyTitle(title) : slug;
  const liveUrl = `/blog/${effectiveSlug || "…"}`;

  /* ------------------------- undo / redo (article body) ----------------------- */
  const pastRef = useRef<CmsPageContent[]>([]);
  const futureRef = useRef<CmsPageContent[]>([]);
  const [historyTick, setHistoryTick] = useState(0); // re-render button states

  const applyContentChange = useCallback(
    (next: CmsPageContent) => {
      setContent((current) => {
        pastRef.current = [...pastRef.current.slice(-59), current];
        futureRef.current = [];
        return next;
      });
      setHistoryTick((t) => t + 1);
    },
    [],
  );

  const undo = useCallback(() => {
    setContent((current) => {
      const previous = pastRef.current.pop();
      if (!previous) return current;
      futureRef.current = [...futureRef.current, current];
      return previous;
    });
    setHistoryTick((t) => t + 1);
  }, []);

  const redo = useCallback(() => {
    setContent((current) => {
      const next = futureRef.current.pop();
      if (!next) return current;
      pastRef.current = [...pastRef.current, current];
      return next;
    });
    setHistoryTick((t) => t + 1);
  }, []);

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y — only outside text fields (native undo stays intact there).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.key.toLowerCase() === "z" && e.shiftKey) || e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  /* ---------------------------------- save ---------------------------------- */
  function buildDto(nextStatus: BlogStatus) {
    const tagsList = tags;
    const coverTrim = cover.url.trim();
    const seoTrim = {
      title: seo.title.trim(),
      description: seo.description.trim(),
      focusKeyword: seo.focusKeyword.trim(),
      canonicalUrl: seo.canonicalUrl.trim(),
      ogTitle: seo.ogTitle.trim(),
      ogDescription: seo.ogDescription.trim(),
      ogImage: seo.ogImage.trim(),
    };
    const seoEmpty = Object.values(seoTrim).every((v) => v === "");
    return {
      title: title.trim(),
      slug: effectiveSlug.trim(),
      ...(subtitle.trim() ? { subtitle: subtitle.trim() } : {}),
      ...(coverTrim
        ? { cover: { url: coverTrim, ...(cover.alt.trim() ? { alt: cover.alt.trim() } : {}), ...(cover.caption.trim() ? { caption: cover.caption.trim() } : {}) } }
        : {}),
      content,
      ...(authorName.trim() ? { authorName: authorName.trim() } : {}),
      ...(categoryId ? { categoryId } : {}),
      tags: tagsList,
      status: nextStatus,
      ...(nextStatus === "scheduled" && publishAtMs != null ? { publishAt: publishAtMs } : {}),
      ...(nextStatus === "published" && publishAtMs != null ? { publishAt: publishAtMs } : {}),
      featured,
      ...(seoEmpty ? {} : seoTrim),
    };
  }

  function currentErrors(nextStatus: BlogStatus): string[] {
    return validateArticle({
      title,
      slug: effectiveSlug,
      subtitle,
      status: nextStatus,
      publishAtMs,
      content,
      tags,
      coverUrl: cover.url,
      seo,
    });
  }

  async function save(nextStatus?: BlogStatus, opts: { auto?: boolean } = {}) {
    const statusToUse = nextStatus ?? status;
    const errors = currentErrors(statusToUse);
    if (errors.length > 0) {
      setValidationErrors(errors);
      setSaveError(null);
      return false;
    }
    setValidationErrors(null);
    setSaveError(null);
    if (opts.auto) setAutoSaving(true);
    else setSaving(true);
    try {
      const body = buildDto(statusToUse);
      const doc = articleId
        ? await apiPost<BlogArticleDoc>(`/admin/blog/articles/${articleId}`, body)
        : await apiPost<BlogArticleDoc>("/admin/blog/articles", body);
      snapshotRef.current = JSON.stringify([
        doc.title,
        doc.slug,
        doc.subtitle ?? "",
        { url: doc.cover?.url ?? "", alt: doc.cover?.alt ?? "", caption: doc.cover?.caption ?? "" },
        doc.authorName,
        doc.categoryId ?? "",
        doc.tags,
        doc.status,
        doc.publishAt ?? null,
        doc.featured === true,
        normalizeContent(asPageDoc(doc)),
        { ...EMPTY_SEO, ...(doc.seo ?? {}) } as EditableSeo,
      ]);
      if (!articleId) {
        router.replace(`/blog/${doc.id}`);
      } else if (doc.slug !== slug || doc.status !== status) {
        hydrateFromDoc(doc);
      }
      if (opts.auto) {
        setLastAutoSavedAt(Date.now());
      } else {
        toast.success(
          statusToUse === "published" ? "Article published" : statusToUse === "scheduled" ? "Article scheduled" : "Draft saved",
          `“${doc.title}” · ${liveUrl}`,
        );
      }
      return true;
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : "Unexpected error — please try again.");
      return false;
    } finally {
      setSaving(false);
      setAutoSaving(false);
    }
  }

  function discard() {
    if (!window.confirm("Discard unsaved changes and restore the last saved state?")) return;
    if (mode === "create") {
      setTitle("");
      setSlug("");
      setSubtitle("");
      setCover({ url: "", alt: "", caption: "" });
      setTagsRaw("");
      setStatus("draft");
      setPublishAtInput("");
      setFeatured(false);
      setContent(emptyArticleContent());
      setSeo(EMPTY_SEO);
      snapshotRef.current = "";
      return;
    }
    if (article) {
      hydrateFromDoc(article);
      snapshotRef.current = "";
    }
  }

  // Automatic draft saving — drafts only, 8s after the last change. Published
  // and scheduled articles always require an explicit save (half-typed content
  // must never reach the public site or a scheduled slot).
  useEffect(() => {
    if (!canWrite || !dirty || saving || autoSaving || !articleHasBlocks(content)) return;
    if (status !== "draft") return;
    const t = setTimeout(() => {
      void save(undefined, { auto: true });
    }, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, status, saving, autoSaving, canWrite, snapshot]);

  /* ---------------------------------- views ---------------------------------- */
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="space-y-4">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-64 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error.message} status={error.status} onRetry={reload} />;
  }

  if (mode === "edit" && !article) {
    return (
      <ErrorState
        message={`No article exists with id “${articleId}”. It may have been deleted — go back to the Blog console.`}
        status={404}
      />
    );
  }

  if (!canWrite) {
    return <ErrorState message="You don't have permission to edit blog articles (blog:write is required)." status={403} />;
  }

  const seoPreviewTitle = seo.title.trim() || title.trim() || "Article title";
  const seoPreviewDescription =
    seo.description.trim() || subtitle.trim() || (content.kind === "document" ? (content.lede ?? "").slice(0, 160) : "");

  return (
    <div>
      {/* ------------------------------ sticky save bar ------------------------------ */}
      <div className="sticky top-20 z-20 mb-6 rounded-xl border border-outline-variant/40 bg-surface-container-lowest/95 px-4 py-3 shadow-[0_2px_12px_rgba(39,24,16,0.10)] backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/blog"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-surface-container-low px-2.5 text-xs font-semibold text-on-surface-variant shadow-sm transition-colors hover:bg-surface-container hover:text-primary"
            >
              <IconChevronLeft className="h-4 w-4" />
              Blog
            </Link>
            <div className="min-w-0">
              <p className="max-w-[18rem] truncate font-display text-base font-semibold text-primary" title={title}>
                {title || "Untitled article"}
              </p>
              <p className="flex items-center gap-1.5 text-[11px] text-on-surface-variant">
                <StatusBadge status={status} />
                {status === "scheduled" && publishAtMs ? (
                  <span className={publishAtMs <= Date.now() ? "font-semibold text-secondary" : ""}>
                    {publishAtMs <= Date.now() ? "due now" : `goes live ${formatSchedule(publishAtMs)}`}
                  </span>
                ) : null}
                <span className="font-mono">{liveUrl}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {dirty ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                <span aria-hidden className="h-2 w-2 animate-ping rounded-full bg-error" />
                Unsaved changes
              </span>
            ) : lastAutoSavedAt ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-secondary">
                <span aria-hidden className="h-2 w-2 rounded-full bg-secondary" />
                Draft auto-saved {new Date(lastAutoSavedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
              </span>
            ) : !dirty ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
                <span aria-hidden className="h-2 w-2 rounded-full bg-secondary" />
                All changes saved
              </span>
            ) : null}
            <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewOpen((v) => !v)}>
              {previewOpen ? "Hide preview" : "Show preview"}
            </Button>
            {status === "published" && article ? (
              <a
                href={storefrontUrl(article.slug)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center rounded-lg bg-surface-container-low px-3 text-xs font-semibold text-on-surface-variant shadow-sm transition-colors hover:bg-surface-container hover:text-primary"
              >
                View on storefront ↗
              </a>
            ) : null}
            <Button type="button" variant="outline" size="sm" disabled={saving || !dirty} onClick={discard}>
              Discard
            </Button>
            <Button type="button" variant="primary" size="sm" loading={saving} onClick={() => void save()}>
              {status === "published" ? "Save Changes" : "Save"}
            </Button>
            {status !== "published" ? (
              <Button type="button" variant="secondary" size="sm" loading={saving} onClick={() => void save("published")}>
                Publish
              </Button>
            ) : (
              <Button type="button" variant="secondary" size="sm" loading={saving} onClick={() => void save("draft")}>
                Unpublish
              </Button>
            )}
          </div>
        </div>
        {autoSaving ? <p className="mt-2 text-[11px] italic text-outline">Auto-saving draft…</p> : null}
      </div>

      {saveError ? (
        <div role="alert" className="mb-4 rounded-xl border border-error/30 bg-error-container px-4 py-3 text-sm font-medium text-on-error-container">
          {saveError}
        </div>
      ) : null}
      {validationErrors && validationErrors.length > 0 ? (
        <div role="alert" className="mb-4 rounded-xl border border-error/30 bg-error-container px-4 py-3">
          <p className="text-sm font-semibold text-on-error-container">Please fix the following before saving:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[13px] text-on-error-container">
            {validationErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* ------------------------------ editor + preview ----------------------------- */}
      <div className={previewOpen ? "grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]" : ""}>
        <div className="min-w-0 space-y-5">
          {/* Basics */}
          <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-[0_1px_8px_rgba(39,24,16,0.05)] sm:p-5">
            <h2 className="label-eyebrow mb-3 text-secondary">Basics</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Title" required hint="2–160 characters — the article headline (and H1) on the storefront.">
                <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={BLOG_LIMITS.title} disabled={saving} />
              </Field>
              <Field
                label="Slug"
                required
                hint={slugLocked ? "Locked — derived from the title. Unlock to customise the URL." : `Live URL: ${liveUrl}`}
              >
                <div className="flex gap-2">
                  <Input
                    value={effectiveSlug}
                    onChange={(e) => {
                      setSlugLocked(false);
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
                    }}
                    maxLength={96}
                    disabled={saving}
                    className="font-mono"
                  />
                  <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setSlugLocked((v) => !v)}>
                    {slugLocked ? "Unlock" : "Lock"}
                  </Button>
                </div>
              </Field>
              <Field label="Subtitle / excerpt" hint="Short deck shown on cards and under the headline. Optional.">
                <Input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={BLOG_LIMITS.subtitle} disabled={saving} />
              </Field>
              <Field label="Author" hint={`Shown on the article page. Defaults to your name (${principal?.displayName ?? "—"}).`}>
                <Input value={authorName} onChange={(e) => setAuthorName(e.target.value)} maxLength={BLOG_LIMITS.author} disabled={saving} />
              </Field>
              <Field label="Category" hint="Editorial categories — managed from the Blog console.">
                <Select value={categoryId} disabled={saving} onChange={(e) => setCategoryId(e.target.value)}>
                  <option value="">No category</option>
                  {(categories ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Tags" hint={`Comma-separated, up to ${BLOG_LIMITS.tags}. Clickable on the storefront for tag browsing.`}>
                <Input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} disabled={saving} placeholder="raw honey, monsoon harvest, meerut" />
              </Field>
            </div>
            {tags.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span key={t} className="rounded-full bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant">
                    {t}
                  </span>
                ))}
              </div>
            ) : null}
            <div className="mt-3">
              <Checkbox
                label="Featured article — pins this story to the Journal homepage hero"
                checked={featured}
                disabled={saving}
                onChange={(e) => setFeatured(e.target.checked)}
              />
            </div>
          </section>

          {/* Cover */}
          <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-[0_1px_8px_rgba(39,24,16,0.05)] sm:p-5">
            <h2 className="label-eyebrow mb-3 text-secondary">Cover image</h2>
            {cover.url.trim() ? (
              <div className="mb-3 overflow-hidden rounded-xl border border-outline-variant/50">
                <img src={cover.url} alt={cover.alt || "Cover preview"} className="max-h-56 w-full object-cover" />
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Upload or pick URL" hint="Uploads go to the self-hosted media library (10MB, jpg/png/webp/avif).">
                <div className="flex flex-wrap items-center gap-2">
                  <MediaUploader
                    onUploaded={(m) => setCover((c) => ({ ...c, url: m.url }))}
                    disabled={saving}
                  >
                    Upload image
                  </MediaUploader>
                  {cover.url.trim() ? (
                    <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => setCover({ url: "", alt: "", caption: "" })}>
                      Remove cover
                    </Button>
                  ) : null}
                </div>
                <Input
                  className="mt-2 font-mono text-xs"
                  value={cover.url}
                  onChange={(e) => setCover((c) => ({ ...c, url: e.target.value }))}
                  placeholder="https://… or paste a media-library URL"
                  disabled={saving}
                />
              </Field>
              <div className="space-y-3">
                <Field label="Alt text" hint="Describes the image for screen readers and SEO.">
                  <Input value={cover.alt} onChange={(e) => setCover((c) => ({ ...c, alt: e.target.value }))} maxLength={BLOG_LIMITS.coverAlt} disabled={saving} />
                </Field>
                <Field label="Caption" hint="Optional — shown under the cover image.">
                  <Input value={cover.caption} onChange={(e) => setCover((c) => ({ ...c, caption: e.target.value }))} maxLength={BLOG_LIMITS.coverCaption} disabled={saving} />
                </Field>
              </div>
            </div>
          </section>

          {/* Publication */}
          <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-[0_1px_8px_rgba(39,24,16,0.05)] sm:p-5">
            <h2 className="label-eyebrow mb-3 text-secondary">Publication</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" hint="Saving never publishes — use Publish for that.">
                <Select value={status} disabled={saving} onChange={(e) => setStatus(e.target.value as BlogStatus)}>
                  <option value="draft">Draft — hidden from the storefront</option>
                  <option value="published">Published — live</option>
                  <option value="scheduled">Scheduled — goes live automatically</option>
                </Select>
              </Field>
              {status === "scheduled" ? (
                <Field label="Publish at" required hint="The API publishes due scheduled articles automatically every minute — nobody needs to be logged in.">
                  <Input type="datetime-local" value={publishAtInput} onChange={(e) => setPublishAtInput(e.target.value)} disabled={saving} />
                </Field>
              ) : status === "published" && publishAtMs ? (
                <Field label="Publication date" hint="Backdated publication — shown as the public date.">
                  <Input type="datetime-local" value={publishAtInput} onChange={(e) => setPublishAtInput(e.target.value)} disabled={saving} />
                </Field>
              ) : null}
            </div>
            {status === "scheduled" && publishAtMs ? (
              <p className="mt-2 text-xs text-on-surface-variant">
                Goes live {publishAtMs <= Date.now() ? "the next time the publisher runs (within a minute)" : formatSchedule(publishAtMs)}.
              </p>
            ) : null}
          </section>

          {/* Content */}
          <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-[0_1px_8px_rgba(39,24,16,0.05)] sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="label-eyebrow text-secondary">Article body</h2>
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="ghost" size="sm" disabled={pastRef.current.length === 0 || saving} onClick={undo} title="Undo (Ctrl+Z)">
                  ↩ Undo
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={futureRef.current.length === 0 || saving}
                  onClick={redo}
                  title="Redo (Ctrl+Shift+Z)"
                >
                  Redo ↪
                </Button>
              </div>
            </div>
            <Field
              label="Lede"
              hint="Optional standfirst under the headline. Supports **bold**, *italic* and [label](/href)."
            >
              <Textarea
                value={content.kind === "document" ? (content.lede ?? "") : ""}
                rows={2}
                maxLength={BLOCK_LIMITS.lede}
                disabled={saving}
                onChange={(e) => applyContentChange(content.kind === "document" ? { ...content, lede: e.target.value } : content)}
              />
            </Field>
            <div className="mt-4">
              <DocumentSectionsEditor
                sections={content.kind === "document" ? content.sections : []}
                onChange={(sections) =>
                  applyContentChange(content.kind === "document" ? { ...content, sections } : content)
                }
                disabled={saving}
                shipping={null}
              />
            </div>
          </section>

          {/* SEO */}
          <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-[0_1px_8px_rgba(39,24,16,0.05)] sm:p-5">
            <h2 className="label-eyebrow mb-3 text-secondary">SEO &amp; social</h2>
            <SerpPreview
              url={`annaadhya.com › journal › ${effectiveSlug || "article"}`}
              title={seoPreviewTitle}
              description={seoPreviewDescription}
            />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="SEO title" hint={`${seo.title.length} / ${BLOG_LIMITS.seoTitle} — blank uses the article title.`}>
                <Input value={seo.title} onChange={(e) => setSeo((s) => ({ ...s, title: e.target.value }))} maxLength={BLOG_LIMITS.seoTitle} disabled={saving} />
              </Field>
              <Field label="Focus keyword" hint="The main search term this article targets — used in the article schema.">
                <Input value={seo.focusKeyword} onChange={(e) => setSeo((s) => ({ ...s, focusKeyword: e.target.value }))} maxLength={BLOG_LIMITS.focusKeyword} disabled={saving} />
              </Field>
              <Field label="SEO description" hint={`${seo.description.length} / ${BLOG_LIMITS.seoDescription} — blank derives from the subtitle or lede.`} className="sm:col-span-2">
                <Textarea value={seo.description} rows={2} maxLength={BLOG_LIMITS.seoDescription} disabled={saving} onChange={(e) => setSeo((s) => ({ ...s, description: e.target.value }))} />
              </Field>
              <Field label="Canonical URL" hint="Rarely needed — set only when this article is syndicated from elsewhere.">
                <Input value={seo.canonicalUrl} onChange={(e) => setSeo((s) => ({ ...s, canonicalUrl: e.target.value }))} className="font-mono text-xs" maxLength={BLOG_LIMITS.canonicalUrl} disabled={saving} />
              </Field>
              <Field label="Social image (Open Graph)" hint="Blank uses the cover image.">
                <Input value={seo.ogImage} onChange={(e) => setSeo((s) => ({ ...s, ogImage: e.target.value }))} className="font-mono text-xs" disabled={saving} />
              </Field>
              <Field label="OG title" hint="Blank uses the SEO title.">
                <Input value={seo.ogTitle} onChange={(e) => setSeo((s) => ({ ...s, ogTitle: e.target.value }))} maxLength={BLOG_LIMITS.ogTitle} disabled={saving} />
              </Field>
              <Field label="OG description" hint="Blank uses the SEO description.">
                <Input value={seo.ogDescription} onChange={(e) => setSeo((s) => ({ ...s, ogDescription: e.target.value }))} maxLength={BLOG_LIMITS.ogDescription} disabled={saving} />
              </Field>
            </div>
          </section>
        </div>

        {/* Preview */}
        {previewOpen ? (
          <div className="xl:sticky xl:top-40">
            <CmsPreview title={title || "Untitled article"} pageType="document" status={status === "scheduled" ? "draft" : status} content={content} shipping={null} />
            {articleHasBlocks(content) && status === "published" && article ? (
              <p className="mt-2 text-center text-[11px] text-outline">
                Preview mirrors the editor state — published changes are visible on the storefront within seconds.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------- data hooks -------------------------------- */

function useArticle(id?: string) {
  return useApiQuery<BlogArticleDoc | null>(async () => {
    if (!id) return null;
    return apiGet<BlogArticleDoc>(`/admin/blog/articles/${id}`);
  }, [id]);
}

function useCategoriesList() {
  return useApiQuery<BlogCategoryDoc[]>(() => apiGet<BlogCategoryDoc[]>("/admin/blog/categories"), []);
}
