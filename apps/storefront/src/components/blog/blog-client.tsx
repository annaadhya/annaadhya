"use client";
/**
 * Journal client bits — the view ping, share row and load-more pager.
 *
 * The view ping fires once per mount from the article page; the API refuses
 * counts for anything not publicly visible (drafts, future-scheduled), so the
 * ping is always honest.
 */
import { useEffect, useRef, useState } from "react";
import type { PublicBlogPost } from "@/lib/types";
import { PUBLIC_API_URL } from "@/lib/api";
import { IconArrowLeft, IconArrowRight, IconCheck, IconLink2 } from "@/components/icons";

/** Fire-and-forget read counter for the article page. */
export function ViewPing({ slug }: { slug: string }) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const url = `${PUBLIC_API_URL}/blog/posts/${encodeURIComponent(slug)}/view`;
    fetch(url, { method: "POST", mode: "cors", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => {
      // Analytics must never disturb the reading experience.
    });
  }, [slug]);
  return null;
}

/** Social share row — href-based share targets (no third-party SDKs), plus copy-link. */
export function ShareRow({ title, slug }: { title: string; slug: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  function pageUrl(): string {
    return typeof window !== "undefined" ? `${window.location.origin}/blog/${slug}` : `/blog/${slug}`;
  }

  const text = encodeURIComponent(`${title} — Annaadhya Journal`);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-label-sm font-bold uppercase tracking-widest text-outline">Share</span>
      <a
        href={`https://api.whatsapp.com/send?text=${text}%20${encodeURIComponent(pageUrl())}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
        className="rounded-full bg-surface-container px-space-md py-1.5 text-label-md font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
      >
        WhatsApp
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(pageUrl())}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className="rounded-full bg-surface-container px-space-md py-1.5 text-label-md font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
      >
        X
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl())}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
        className="rounded-full bg-surface-container px-space-md py-1.5 text-label-md font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
      >
        Facebook
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(pageUrl());
            setCopied(true);
          } catch {
            // Clipboard permission denied — the link is right there in the address bar anyway.
          }
        }}
        aria-label="Copy link to this article"
        className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-space-md py-1.5 text-label-md font-semibold text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
      >
        {copied ? <IconCheck size={14} /> : <IconLink2 size={14} />}
        {copied ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}

/** Load-more pager: fetches the next page of the public posts endpoint and
 *  appends it to the server-rendered grid. */
export function LoadMore({ query, nextPage }: { query: Record<string, string>; nextPage: number }) {
  const [items, setItems] = useState<PublicBlogPost[]>([]);
  const [page, setPage] = useState(nextPage);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);

  async function fetchMore() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ ...query, page: String(page) });
      const res = await fetch(`${PUBLIC_API_URL}/blog/posts?${params.toString()}`, { headers: { accept: "application/json" } });
      const json = (await res.json()) as { ok?: boolean; data?: { items?: PublicBlogPost[]; hasMore?: boolean } };
      const posts = json.data?.items ?? [];
      setItems((prev) => [...prev, ...posts]);
      setHasMore(Boolean(json.data?.hasMore));
      setPage((p) => p + 1);
    } catch {
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {items.length > 0 ? (
        <div className="grid gap-space-lg sm:grid-cols-2 lg:grid-cols-3">
          {items.map((post) => (
            <LoadMoreCard key={post.slug} post={post} />
          ))}
        </div>
      ) : null}
      {hasMore ? (
        <div className="mt-space-lg flex justify-center">
          <button
            type="button"
            onClick={() => void fetchMore()}
            disabled={loading}
            className="btn-outline inline-flex items-center gap-2 px-space-lg text-label-lg disabled:opacity-60"
          >
            {loading ? "Loading…" : "Load more stories"}
            {!loading ? <IconArrowRight size={16} /> : null}
          </button>
        </div>
      ) : null}
    </>
  );
}

function LoadMoreCard({ post }: { post: PublicBlogPost }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-line-warm/70 bg-soft-cream shadow-[0_1px_10px_rgba(39,24,16,0.06)] transition-shadow duration-300 hover:shadow-[0_10px_28px_rgba(39,24,16,0.12)]">
      <a href={`/blog/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden" aria-label={post.title}>
        {post.cover?.url ? (
          <img
            src={post.cover.url}
            alt={post.cover.alt ?? post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div aria-hidden className="h-full w-full bg-surface-container-high" />
        )}
      </a>
      <div className="flex flex-1 flex-col gap-2 p-space-md">
        {post.categoryName && post.categorySlug ? (
          <a href={`/blog/category/${post.categorySlug}`} className="inline-flex w-fit items-center rounded-full bg-primary-fixed px-3 py-1 text-[0.625rem] font-bold uppercase tracking-wider text-on-primary-fixed">
            {post.categoryName}
          </a>
        ) : null}
        <h3 className="font-display text-lg font-semibold leading-snug text-primary">
          <a href={`/blog/${post.slug}`} className="transition-colors hover:text-primary-container">
            {post.title}
          </a>
        </h3>
        {post.excerpt ? <p className="line-clamp-3 text-body-sm leading-relaxed text-umber-soft">{post.excerpt}</p> : null}
        <p className="mt-auto pt-space-xs text-label-md text-umber-soft">
          {post.authorName} · {new Date(post.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · {post.readingMinutes} min read
        </p>
      </div>
    </article>
  );
}

/** Prev/next article navigation for the bottom of the reading page. */
export function PrevNextNav({ older, newer }: { older: PublicBlogPost | null; newer: PublicBlogPost | null }) {
  if (!older && !newer) return null;
  return (
    <nav aria-label="More articles" className="grid gap-space-md sm:grid-cols-2">
      <div>
        {older ? (
          <a href={`/blog/${older.slug}`} className="group block h-full rounded-xl border border-line-warm/70 bg-soft-cream p-space-md transition-shadow hover:shadow-[0_8px_24px_rgba(39,24,16,0.10)]">
            <span className="flex items-center gap-1.5 text-label-sm font-bold uppercase tracking-widest text-outline">
              <IconArrowLeft size={14} />
              Older story
            </span>
            <span className="font-display mt-space-xs block text-lg font-semibold leading-snug text-primary transition-colors group-hover:text-primary-container">
              {older.title}
            </span>
          </a>
        ) : null}
      </div>
      <div className="sm:text-right">
        {newer ? (
          <a href={`/blog/${newer.slug}`} className="group block h-full rounded-xl border border-line-warm/70 bg-soft-cream p-space-md transition-shadow hover:shadow-[0_8px_24px_rgba(39,24,16,0.10)]">
            <span className="flex items-center justify-end gap-1.5 text-label-sm font-bold uppercase tracking-widest text-outline">
              Newer story
              <IconArrowRight size={14} />
            </span>
            <span className="font-display mt-space-xs block text-lg font-semibold leading-snug text-primary transition-colors group-hover:text-primary-container">
              {newer.title}
            </span>
          </a>
        ) : null}
      </div>
    </nav>
  );
}
