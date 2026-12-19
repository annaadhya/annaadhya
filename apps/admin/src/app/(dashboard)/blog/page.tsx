"use client";
/**
 * /blog — the Blog management console.
 *
 * Metric tiles (total / published / draft / scheduled), search + status +
 * category + sort filters, the article table with quick actions (edit, view,
 * duplicate, publish/unpublish, delete) and the category manager.
 *
 * Endpoints: GET /admin/blog/stats · GET /admin/blog/articles?search&status&categoryId&sort&page&pageSize
 * · POST …/articles/:id/status · POST …/articles/:id/duplicate · DELETE …/articles/:id
 * · GET/POST/POST/DELETE /admin/blog/categories…
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError, apiDelete, apiGet, apiPost, can } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useApiQuery, usePageTitle } from "@/lib/hooks";
import { useToast } from "@/lib/toast";
import type { BlogArticleDoc, BlogCategoryDoc, BlogStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { TableSkeleton } from "@/components/ui/skeleton";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { formatSchedule, scheduleDue, storefrontUrl } from "@/components/blog/blog-shared";
import { IconChevronLeft, IconChevronRight } from "@/components/inventory/icons";

interface AdminListResult {
  docs: BlogArticleDoc[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

interface Stats {
  total: number;
  published: number;
  draft: number;
  scheduled: number;
  featured: number;
}

const PAGE_SIZE = 10;

/** Small metric tile (same idiom as the products console). */
function MetricCard({ label, value, note, tone }: { label: string; value: number | string; note?: string; tone: "primary" | "secondary" | "neutral" | "amber" }) {
  const toneClass =
    tone === "primary"
      ? "text-primary"
      : tone === "secondary"
        ? "text-secondary"
        : tone === "amber"
          ? "text-tertiary"
          : "text-on-surface-variant";
  return (
    <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4">
      <p className="text-[11px] font-bold uppercase tracking-widest text-outline">{label}</p>
      <p className={`mt-1 font-display text-3xl font-semibold ${toneClass}`}>{value}</p>
      {note ? <p className="mt-0.5 text-xs text-on-surface-variant">{note}</p> : null}
    </div>
  );
}

const selectClasses =
  "h-11 w-full appearance-none rounded-lg bg-surface-container-lowest px-4 pr-8 text-body-md text-on-surface shadow-[0_0_0_1px_rgba(217,193,194,0.6)] transition-shadow focus:shadow-[0_0_0_2px_#541620] focus:outline-none";

export default function BlogConsolePage() {
  usePageTitle("Blog");
  const router = useRouter();
  const { principal } = useAuth();
  const toast = useToast();
  const canWrite = can(principal, "blog:write");

  /* ------------------------------- list state ------------------------------- */
  const [search, setSearch] = useState("");
  const [searchDebounced, setSearchDebounced] = useState("");
  const [status, setStatus] = useState<BlogStatus | "all">("all");
  const [categoryId, setCategoryId] = useState("");
  const [sort, setSort] = useState<"recent" | "oldest" | "views" | "title">("recent");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearchDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const listQuery = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE), sort });
    if (searchDebounced.trim()) params.set("search", searchDebounced.trim());
    if (status !== "all") params.set("status", status);
    if (categoryId) params.set("categoryId", categoryId);
    return params.toString();
  }, [page, sort, searchDebounced, status, categoryId]);

  const { data: stats } = useApiQuery<Stats>(() => apiGet<Stats>("/admin/blog/stats"), []);
  const { data: categories } = useApiQuery<BlogCategoryDoc[]>(() => apiGet<BlogCategoryDoc[]>("/admin/blog/categories"), []);
  const { data, loading, error, reload } = useApiQuery<AdminListResult>(
    () => apiGet<AdminListResult>(`/admin/blog/articles?${listQuery}`),
    [listQuery],
  );

  const docs = data?.docs ?? [];
  const categoryById = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories]);

  /* ------------------------------ row actions ------------------------------- */
  const [menuId, setMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuId(null);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogArticleDoc | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  async function setStatusFor(doc: BlogArticleDoc, next: BlogStatus) {
    setBusyId(doc.id);
    try {
      await apiPost(`/admin/blog/articles/${doc.id}/status`, { status: next });
      toast.success(next === "published" ? "Article published" : next === "scheduled" ? "Article scheduled" : "Article unpublished", `“${doc.title}”`);
      reload();
    } catch (err) {
      toast.error("Could not update the article", err instanceof ApiError ? err.message : "Please try again.");
    } finally {
      setBusyId(null);
      setMenuId(null);
    }
  }

  async function duplicate(doc: BlogArticleDoc) {
    setBusyId(doc.id);
    try {
      const copy = await apiPost<BlogArticleDoc>(`/admin/blog/articles/${doc.id}/duplicate`, {});
      toast.success("Draft copy created", `“${copy.title}” — opening it for editing.`);
      setMenuId(null);
      router.push(`/blog/${copy.id}`);
    } catch (err) {
      toast.error("Could not duplicate", err instanceof ApiError ? err.message : "Please try again.");
      setMenuId(null);
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiDelete(`/admin/blog/articles/${deleteTarget.id}`);
      toast.success("Article deleted", `“${deleteTarget.title}” is gone from the storefront and the console.`);
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error("Could not delete", err instanceof ApiError ? err.message : "Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  /* ------------------------------ category manager --------------------------- */
  const [catForm, setCatForm] = useState<{ id: string | null; name: string; slug: string; description: string } | null>(null);
  const [catSaving, setCatSaving] = useState(false);
  const [catDeleteTarget, setCatDeleteTarget] = useState<BlogCategoryDoc | null>(null);
  const [catError, setCatError] = useState<string | null>(null);

  async function saveCategory() {
    if (!catForm) return;
    if (catForm.name.trim().length < 2) {
      setCatError("Category name must be at least 2 characters.");
      return;
    }
    setCatSaving(true);
    setCatError(null);
    try {
      const body = {
        name: catForm.name.trim(),
        ...(catForm.slug.trim() ? { slug: catForm.slug.trim() } : {}),
        ...(catForm.description.trim() ? { description: catForm.description.trim() } : {}),
      };
      if (catForm.id) {
        await apiPost(`/admin/blog/categories/${catForm.id}`, body);
        toast.success("Category updated", catForm.name);
      } else {
        await apiPost("/admin/blog/categories", body);
        toast.success("Category created", catForm.name);
      }
      setCatForm(null);
      reload();
    } catch (err) {
      setCatError(err instanceof ApiError ? err.message : "Please try again.");
    } finally {
      setCatSaving(false);
    }
  }

  async function deleteCategory() {
    if (!catDeleteTarget) return;
    setCatSaving(true);
    try {
      await apiDelete(`/admin/blog/categories/${catDeleteTarget.id}`);
      toast.success("Category deleted", catDeleteTarget.name);
      setCatDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error("Could not delete category", err instanceof ApiError ? err.message : "Please try again.");
    } finally {
      setCatSaving(false);
    }
  }

  const total = data?.total ?? 0;
  const pageCount = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Blog"
        eyebrow="Storefront"
        description="The Annaadhya Journal — editorial articles for the storefront, from apiary stories to buying guides."
        actions={
          <>
            <Button variant="outline" onClick={() => setCategoriesOpen(true)}>
              Manage categories
            </Button>
            {canWrite ? (
              <Link href="/blog/new">
                <Button variant="primary">New Article</Button>
              </Link>
            ) : null}
          </>
        }
      />

      {/* metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total articles" value={stats?.total ?? 0} note={`${stats?.featured ?? 0} featured`} tone="neutral" />
        <MetricCard label="Published" value={stats?.published ?? 0} note="Live on the storefront" tone="primary" />
        <MetricCard label="Drafts" value={stats?.draft ?? 0} note="Hidden until published" tone="secondary" />
        <MetricCard label="Scheduled" value={stats?.scheduled ?? 0} note="Auto-publishes on time" tone="amber" />
      </div>

      {/* filters */}
      <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4">
        <div className="grid gap-3 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <Input
            aria-label="Search articles"
            placeholder="Search title, body, tags…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <span className="relative">
            <Select aria-label="Filter by status" className={selectClasses} value={status} onChange={(e) => { setStatus(e.target.value as BlogStatus | "all"); setPage(1); }}>
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
            </Select>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
          <span className="relative">
            <Select aria-label="Filter by category" className={selectClasses} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setPage(1); }}>
              <option value="">All categories</option>
              {(categories ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
          <span className="relative">
            <Select aria-label="Sort articles" className={selectClasses} value={sort} onChange={(e) => { setSort(e.target.value as typeof sort); setPage(1); }}>
              <option value="recent">Recently updated</option>
              <option value="oldest">Oldest first</option>
              <option value="views">Most read</option>
              <option value="title">Title A→Z</option>
            </Select>
            <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </div>
      </div>

      {/* table */}
      {error ? (
        <ErrorState message={error.message} status={error.status} onRetry={reload} />
      ) : loading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : docs.length === 0 ? (
        <EmptyState
          title={searchDebounced || status !== "all" || categoryId ? "No articles match these filters" : "No articles yet"}
          description={
            searchDebounced || status !== "all" || categoryId
              ? "Try a different search, status or category."
              : "Write your first Journal article — it appears on the storefront the moment you publish."
          }
          action={
            canWrite ? (
              <Link href="/blog/new">
                <Button variant="primary">New Article</Button>
              </Link>
            ) : null
          }
        />
      ) : (
        <div className="rounded-xl border border-outline-variant/40 bg-surface-container-lowest">
          <Table>
            <THead>
              <TR>
                <TH>Article</TH>
                <TH>Category</TH>
                <TH>Status</TH>
                <TH>Views</TH>
                <TH>Updated</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {docs.map((doc) => {
                const category = doc.categoryId ? categoryById.get(doc.categoryId) : undefined;
                const due = scheduleDue(doc);
                return (
                  <TR key={doc.id} onClick={() => router.push(`/blog/${doc.id}`)} className="cursor-pointer">
                    <TD>
                      <div className="flex items-center gap-3">
                        {doc.cover?.url ? (
                          <img src={doc.cover.url} alt="" className="h-10 w-14 shrink-0 rounded-md object-cover" loading="lazy" />
                        ) : (
                          <span aria-hidden className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md bg-surface-container text-[10px] font-bold uppercase tracking-wider text-outline">
                            Text
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="max-w-[20rem] truncate text-[13px] font-semibold text-on-surface" title={doc.title}>
                            {doc.title}
                            {doc.featured ? <span className="ml-1.5 rounded-full bg-tertiary-fixed px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-on-tertiary-fixed">Featured</span> : null}
                          </p>
                          <p className="truncate font-mono text-[11px] text-outline">/blog/{doc.slug}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      {category ? (
                        <span className="rounded-full bg-surface-container px-2.5 py-1 text-xs font-medium text-on-surface-variant">{category.name}</span>
                      ) : (
                        <span className="text-xs text-outline">—</span>
                      )}
                    </TD>
                    <TD>
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={doc.status} />
                        {doc.status === "scheduled" && doc.publishAt ? (
                          <span className={`text-[10px] ${due ? "font-semibold text-secondary" : "text-outline"}`}>
                            {due ? "due now" : formatSchedule(doc.publishAt)}
                          </span>
                        ) : null}
                      </div>
                    </TD>
                    <TD className="text-tabular text-[13px] text-on-surface-variant">{doc.views}</TD>
                    <TD className="text-[13px] text-on-surface-variant">
                      {new Date(doc.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </TD>
                    <TD className="text-right">
                      <div className="relative inline-block" ref={menuId === doc.id ? menuRef : undefined}>
                        <button
                          type="button"
                          aria-label={`Actions for ${doc.title}`}
                          aria-expanded={menuId === doc.id}
                          disabled={busyId === doc.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuId(menuId === doc.id ? null : doc.id);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container hover:text-primary"
                        >
                          ⋯
                        </button>
                        {menuId === doc.id ? (
                          <div
                            role="menu"
                            className="absolute right-0 top-9 z-30 w-52 rounded-xl border border-outline-variant/40 bg-surface-container-lowest py-1.5 shadow-[0_8px_24px_rgba(39,24,16,0.14)]"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left text-[13px] font-medium text-on-surface hover:bg-surface-container" onClick={() => router.push(`/blog/${doc.id}`)}>
                              Edit article
                            </button>
                            {doc.status === "published" ? (
                              <a role="menuitem" href={storefrontUrl(doc.slug)} target="_blank" rel="noopener noreferrer" className="block w-full px-3 py-2 text-left text-[13px] font-medium text-on-surface hover:bg-surface-container">
                                View on storefront ↗
                              </a>
                            ) : null}
                            {canWrite ? (
                              <>
                                <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left text-[13px] font-medium text-on-surface hover:bg-surface-container" onClick={() => void duplicate(doc)}>
                                  Duplicate as draft
                                </button>
                                {doc.status === "published" ? (
                                  <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left text-[13px] font-medium text-on-surface hover:bg-surface-container" onClick={() => void setStatusFor(doc, "draft")}>
                                    Unpublish
                                  </button>
                                ) : (
                                  <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left text-[13px] font-medium text-on-surface hover:bg-surface-container" onClick={() => void setStatusFor(doc, "published")}>
                                    Publish now
                                  </button>
                                )}
                                <div className="my-1 border-t border-outline-variant/40" />
                                <button type="button" role="menuitem" className="block w-full px-3 py-2 text-left text-[13px] font-medium text-error hover:bg-surface-container" onClick={() => { setDeleteTarget(doc); setMenuId(null); }}>
                                  Delete article
                                </button>
                              </>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
          {/* pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/40 px-4 py-3">
            <p className="text-xs text-on-surface-variant">
              Showing {docs.length} of {total} article{total === 1 ? "" : "s"}
              {searchDebounced || status !== "all" || categoryId ? " (filtered)" : ""}
            </p>
            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page">
                <IconChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-2 text-xs font-semibold text-on-surface">
                {page} / {pageCount}
              </span>
              <Button variant="ghost" size="sm" disabled={page >= pageCount} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
                <IconChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* delete article dialog */}
      <Dialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete this article?"
        description={`“${deleteTarget?.title ?? ""}” will be removed from the storefront immediately. This cannot be undone.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
              Delete article
            </Button>
          </>
        }
      >
        {null}
      </Dialog>

      {/* category manager dialog */}
      <Dialog
        open={categoriesOpen}
        onClose={() => { setCategoriesOpen(false); setCatForm(null); setCatError(null); }}
        title="Blog categories"
        description="Editorial sections readers browse by on the Journal. Deleting a category requires moving its articles first."
        wide
      >
        <div className="space-y-3">
          {(categories ?? []).map((c) => (
            <div key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant/40 bg-surface-container-low px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-on-surface">{c.name}</p>
                <p className="truncate font-mono text-[11px] text-outline">/blog/category/{c.slug}{c.description ? ` · ${c.description}` : ""}</p>
              </div>
              {canWrite ? (
                <div className="flex shrink-0 gap-1.5">
                  <Button variant="ghost" size="sm" onClick={() => setCatForm({ id: c.id, name: c.name, slug: c.slug, description: c.description ?? "" })}>
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setCatDeleteTarget(c)}>
                    Delete
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
          {canWrite ? (
            catForm ? (
              <div className="rounded-xl border border-primary/25 bg-surface-container px-3 py-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Name" required>
                    <Input value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} maxLength={80} />
                  </Field>
                  <Field label="Slug" hint="Lowercase-with-dashes; blank keeps it stable on rename.">
                    <Input value={catForm.slug} onChange={(e) => setCatForm({ ...catForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} className="font-mono text-xs" maxLength={96} />
                  </Field>
                  <Field label="Description" className="sm:col-span-2">
                    <Textarea value={catForm.description} rows={2} maxLength={400} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} />
                  </Field>
                </div>
                {catError ? <p role="alert" className="mt-1 text-xs font-medium text-error">{catError}</p> : null}
                <div className="mt-2 flex justify-end gap-2">
                  <Button variant="ghost" size="sm" disabled={catSaving} onClick={() => { setCatForm(null); setCatError(null); }}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm" loading={catSaving} onClick={() => void saveCategory()}>
                    {catForm.id ? "Save changes" : "Create category"}
                  </Button>
                </div>
              </div>
            ) : (
              <Button variant="outline" onClick={() => setCatForm({ id: null, name: "", slug: "", description: "" })}>
                + Add category
              </Button>
            )
          ) : null}
        </div>
      </Dialog>

      {/* category delete dialog */}
      <Dialog
        open={catDeleteTarget !== null}
        onClose={() => setCatDeleteTarget(null)}
        title="Delete this category?"
        description={`“${catDeleteTarget?.name ?? ""}” will disappear from the Journal's browse chips. Articles must be moved to another category first — the API refuses otherwise.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setCatDeleteTarget(null)} disabled={catSaving}>
              Cancel
            </Button>
            <Button variant="danger" loading={catSaving} onClick={() => void deleteCategory()}>
              Delete category
            </Button>
          </>
        }
      >
        {null}
      </Dialog>
    </div>
  );
}
