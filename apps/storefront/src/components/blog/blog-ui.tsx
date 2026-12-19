/**
 * Journal UI — server-rendered building blocks for the blog pages.
 *
 * The visual language is the storefront's own: ivory canvas, Playfair display
 * headlines, heritage eyebrow labels, gold hairlines, arch-framed imagery.
 * Nothing here introduces a foreign design system.
 */
import Link from "next/link";
import type { PublicBlogPost } from "@/lib/types";
import { IconArrowRight, IconCalendar, IconClock, IconEye } from "@/components/icons";

const COVER_FALLBACK = "linear-gradient(135deg, #702c35 0%, #45342a 60%, #c39a48 100%)";

export function formatDate(millis: number): string {
  return new Date(millis).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

/** Category pill — links into the category browse. */
export function CategoryChip({ name, slug }: { name: string; slug: string }) {
  return (
    <Link
      href={`/blog/category/${slug}`}
      className="inline-flex items-center rounded-full bg-primary-fixed px-3 py-1 text-[0.625rem] font-bold uppercase tracking-wider text-on-primary-fixed transition-colors hover:bg-primary hover:text-on-primary"
    >
      {name}
    </Link>
  );
}

/** Byline strip: author · date · reading time (optional views). */
export function PostMeta({ post, showViews = false }: { post: PublicBlogPost; showViews?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-space-md gap-y-1 text-label-md text-umber-soft">
      <span className="font-medium text-on-surface">{post.authorName}</span>
      <span aria-hidden className="h-1 w-1 rounded-full bg-gold-deep/60" />
      <span className="inline-flex items-center gap-1">
        <IconCalendar size={13} />
        {formatDate(post.publishedAt)}
      </span>
      <span aria-hidden className="h-1 w-1 rounded-full bg-gold-deep/60" />
      <span className="inline-flex items-center gap-1">
        <IconClock size={13} />
        {post.readingMinutes} min read
      </span>
      {showViews && post.views > 0 ? (
        <>
          <span aria-hidden className="h-1 w-1 rounded-full bg-gold-deep/60" />
          <span className="inline-flex items-center gap-1">
            <IconEye size={13} />
            {post.views}
          </span>
        </>
      ) : null}
    </p>
  );
}

/** Standard article card for grids (cover, category, title, excerpt, meta). */
export function ArticleCard({ post }: { post: PublicBlogPost }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-line-warm/70 bg-soft-cream shadow-[0_1px_10px_rgba(39,24,16,0.06)] transition-shadow duration-300 hover:shadow-[0_10px_28px_rgba(39,24,16,0.12)]">
      <Link href={`/blog/${post.slug}`} className="relative block aspect-[16/10] overflow-hidden" aria-label={post.title}>
        {post.cover?.url ? (
          <img
            src={post.cover.url}
            alt={post.cover.alt ?? post.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div aria-hidden className="h-full w-full" style={{ background: COVER_FALLBACK }} />
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-space-md">
        {post.categoryName && post.categorySlug ? (
          <div className="w-fit">
            <CategoryChip name={post.categoryName} slug={post.categorySlug} />
          </div>
        ) : null}
        <h3 className="font-display text-lg font-semibold leading-snug text-primary">
          <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary-container">
            {post.title}
          </Link>
        </h3>
        {post.excerpt ? <p className="line-clamp-3 text-body-sm leading-relaxed text-umber-soft">{post.excerpt}</p> : null}
        <div className="mt-auto pt-space-xs">
          <PostMeta post={post} />
        </div>
      </div>
    </article>
  );
}

export function ArticleGrid({ posts }: { posts: PublicBlogPost[] }) {
  return (
    <div className="grid gap-space-lg sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <ArticleCard key={post.slug} post={post} />
      ))}
    </div>
  );
}

/** The large featured-story layout for the Journal homepage. */
export function FeaturedStory({ post }: { post: PublicBlogPost }) {
  return (
    <article className="grid items-stretch gap-space-lg lg:grid-cols-2">
      <Link
        href={`/blog/${post.slug}`}
        className="group relative block overflow-hidden rounded-b-2xl rounded-t-[130px] border border-line-warm/70 shadow-[0_14px_40px_rgba(39,24,16,0.16)]"
        aria-label={post.title}
      >
        <div aria-hidden className="absolute -inset-3 -rotate-1 rounded-b-2xl rounded-t-[130px] bg-surface-container-high" />
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-b-2xl rounded-t-[130px]">
          {post.cover?.url ? (
            <img
              src={post.cover.url}
              alt={post.cover.alt ?? post.title}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
            />
          ) : (
            <div aria-hidden className="h-full w-full" style={COVER_FALLBACK as unknown as React.CSSProperties} />
          )}
        </div>
      </Link>
      <div className="flex flex-col justify-center gap-space-md lg:pl-space-md">
        <p className="flex items-center gap-2">
          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary-container" />
          <span className="text-label-sm font-bold uppercase tracking-widest text-primary-container">Featured story</span>
        </p>
        {post.categoryName && post.categorySlug ? (
          <div className="w-fit">
            <CategoryChip name={post.categoryName} slug={post.categorySlug} />
          </div>
        ) : null}
        <h2 className="font-display text-headline-lg-mobile font-semibold leading-tight tracking-tight text-primary lg:text-headline-lg">
          <Link href={`/blog/${post.slug}`} className="transition-colors hover:text-primary-container">
            {post.title}
          </Link>
        </h2>
        {post.excerpt ? <p className="max-w-prose text-body-lg leading-relaxed text-umber-soft">{post.excerpt}</p> : null}
        <PostMeta post={post} />
        <Link
          href={`/blog/${post.slug}`}
          className="btn-primary mt-space-xs inline-flex w-fit items-center gap-2 px-space-lg text-label-lg"
        >
          Read the story
          <IconArrowRight size={16} />
        </Link>
      </div>
    </article>
  );
}

/** Most-read list — numbered, editorial, compact. */
export function PopularList({ posts }: { posts: PublicBlogPost[] }) {
  return (
    <ol className="grid gap-space-md sm:grid-cols-2">
      {posts.map((post, i) => (
        <li key={post.slug}>
          <Link
            href={`/blog/${post.slug}`}
            className="group flex gap-space-md rounded-xl border border-line-warm/60 bg-soft-cream p-space-md transition-shadow duration-300 hover:shadow-[0_8px_24px_rgba(39,24,16,0.10)]"
          >
            <span aria-hidden className="font-display text-3xl font-semibold text-gold-deep/70">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="min-w-0">
              <span className="font-display block text-base font-semibold leading-snug text-primary transition-colors group-hover:text-primary-container">
                {post.title}
              </span>
              <span className="mt-1 flex items-center gap-2 text-label-sm text-umber-soft">
                <IconEye size={13} />
                {post.views} reads
                {post.categoryName ? <span aria-hidden>· {post.categoryName}</span> : null}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Section heading with the gold-dot eyebrow idiom. */
export function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-space-lg">
      <p className="flex items-center gap-2">
        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary-container" />
        <span className="text-label-sm font-bold uppercase tracking-widest text-primary-container">{eyebrow}</span>
      </p>
      <h2 className="font-display mt-space-xs text-headline-lg-mobile font-semibold tracking-tight text-primary lg:text-headline-lg">
        {title}
      </h2>
    </div>
  );
}
