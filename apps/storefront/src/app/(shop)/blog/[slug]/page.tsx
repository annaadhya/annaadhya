/**
 * /blog/[slug] — the article reading page.
 *
 * A premium food-and-wellness magazine layout in the storefront's heritage
 * language: breadcrumb, category chip, display headline, byline + share row,
 * large cover figure, "In this article" table of contents, the structured
 * block body (same renderer as CMS pages — no raw HTML anywhere), tags,
 * related stories and older/newer navigation. Article JSON-LD is emitted for
 * search engines; a client-side ping counts the read.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogPost } from "@/lib/api";
import type { PublicBlogPost } from "@/lib/types";
import { CmsBlocks } from "@/components/blocks/document-blocks";
import { IconTag } from "@/components/icons";
import { ArticleCard, CategoryChip, PostMeta } from "@/components/blog/blog-ui";
import { PrevNextNav, ShareRow, ViewPing } from "@/components/blog/blog-client";

export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Article not found" };
  const title = post.seo?.title ?? post.title;
  const description =
    post.seo?.description ?? post.subtitle ?? post.excerpt ?? `${post.title} — The Annaadhya Journal.`;
  const ogImage = post.seo?.ogImage ?? post.cover?.url;
  return {
    title,
    description,
    keywords: post.seo?.focusKeyword ? [post.seo.focusKeyword, ...post.tags] : post.tags,
    alternates: { canonical: post.seo?.canonicalUrl || `/blog/${post.slug}` },
    openGraph: {
      title: post.seo?.ogTitle ?? title,
      description: post.seo?.ogDescription ?? description,
      type: "article",
      siteName: "Annaadhya Products",
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
      publishedTime: new Date(post.publishedAt).toISOString(),
      authors: [post.authorName],
      tags: post.tags,
    },
  };
}

/** "In this article" TOC entries are computed inline below from the section
 *  titles (anchor ids match the rendered section wrappers). */

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const sections = post.content.kind === "document" ? post.content.sections : [];
  const toc = sections.map((s, i) => ({ id: s.id ?? `section-${i + 1}`, label: s.toc ?? s.title ?? "" })).filter((t) => t.label);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    ...(post.subtitle ? { alternativeHeadline: post.subtitle } : {}),
    ...(post.cover?.url ? { image: [post.cover.url] } : {}),
    ...(post.seo?.ogImage ? { image: [post.seo.ogImage] } : {}),
    author: { "@type": "Person", name: post.authorName },
    publisher: { "@type": "Organization", name: "Annaadhya Products" },
    datePublished: new Date(post.publishedAt).toISOString(),
    dateModified: new Date(post.updatedAt).toISOString(),
    description: post.seo?.description ?? post.excerpt ?? post.subtitle ?? undefined,
    keywords: [post.seo?.focusKeyword, ...post.tags].filter(Boolean).join(", "),
    mainEntityOfPage: { "@type": "WebPage", "@id": `/blog/${post.slug}` },
  };

  return (
    <div className="bg-ivory">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ViewPing slug={post.slug} />
      <article className="mx-auto max-w-7xl px-margin-mobile py-space-xl lg:px-margin">
        {/* Header */}
        <header className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb" className="mb-space-md">
            <ol className="flex flex-wrap items-center gap-1.5 text-label-md text-umber-soft">
              <li>
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/blog" className="transition-colors hover:text-primary">
                  Journal
                </Link>
              </li>
              {post.categoryName && post.categorySlug ? (
                <>
                  <li aria-hidden>/</li>
                  <li>
                    <Link href={`/blog/category/${post.categorySlug}`} className="transition-colors hover:text-primary">
                      {post.categoryName}
                    </Link>
                  </li>
                </>
              ) : null}
              <li aria-hidden>/</li>
              <li className="line-clamp-1 text-on-surface">{post.title}</li>
            </ol>
          </nav>

          <div className="mt-space-md">{post.categoryName && post.categorySlug ? <CategoryChip name={post.categoryName} slug={post.categorySlug} /> : null}</div>
          <h1 className="font-display mt-space-sm text-display-md-mobile font-semibold leading-tight tracking-tight text-primary lg:text-display-md">
            {post.title}
          </h1>
          {post.subtitle ? (
            <p className="mt-space-md text-body-lg leading-relaxed text-umber-soft">{post.subtitle}</p>
          ) : null}
          <div className="mt-space-md">
            <PostMeta post={post} showViews />
          </div>
          <div className="mt-space-md">
            <ShareRow title={post.title} slug={post.slug} />
          </div>
        </header>

        {/* Cover */}
        {post.cover?.url ? (
          <figure className="mx-auto mt-space-xl max-w-4xl overflow-hidden rounded-b-2xl rounded-t-[130px] border border-line-warm/70 shadow-[0_14px_40px_rgba(39,24,16,0.16)]">
            <img src={post.cover.url} alt={post.cover.alt ?? post.title} className="max-h-[520px] w-full object-cover" />
            {post.cover.caption ? (
              <figcaption className="bg-surface-container px-space-md py-space-xs text-center text-[0.6875rem] text-umber-soft">
                {post.cover.caption}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        {/* TOC */}
        {toc.length > 1 ? (
          <nav aria-label="In this article" className="mx-auto mt-space-xl max-w-3xl rounded-md border border-outline-variant/50 bg-surface-container-low p-space-md">
            <p className="text-label-md font-semibold uppercase tracking-widest text-outline">In this article</p>
            <ul className="mt-space-sm grid gap-space-xs sm:grid-cols-2">
              {toc.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`} className="text-body-sm text-primary underline-offset-2 transition-colors hover:underline">
                    {entry.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        {/* Body */}
        <div className="mx-auto mt-space-xl max-w-3xl space-y-space-xl">
          {sections.map((section, i) => (
            <section key={section.id ?? i} id={section.id ?? `section-${i + 1}`} className="scroll-mt-28 space-y-space-lg">
              {section.eyebrow ? (
                <p className="text-label-sm font-bold uppercase tracking-widest text-on-tertiary-container">{section.eyebrow}</p>
              ) : null}
              {section.title ? (
                <h2 className="font-display text-2xl font-semibold text-primary lg:text-3xl">{section.title}</h2>
              ) : null}
              <CmsBlocks blocks={section.blocks} />
            </section>
          ))}
        </div>

        {/* Tags */}
        {post.tags.length > 0 ? (
          <div className="mx-auto mt-space-xl max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <IconTag size={15} className="text-outline" />
              {post.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-surface-container px-3 py-1.5 text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                >
                  {tag}
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        {/* Related */}
        {post.related.length > 0 ? (
          <section className="mt-space-xl" aria-label="Related articles">
            <div className="mb-space-lg">
              <p className="flex items-center gap-2">
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-primary-container" />
                <span className="text-label-sm font-bold uppercase tracking-widest text-primary-container">Keep reading</span>
              </p>
              <h2 className="font-display mt-space-xs text-headline-lg-mobile font-semibold tracking-tight text-primary lg:text-headline-md">
                Related stories
              </h2>
            </div>
            <div className="grid gap-space-lg sm:grid-cols-2 lg:grid-cols-3">
              {post.related.map((related) => (
                <ArticleCard key={related.slug} post={related as PublicBlogPost} />
              ))}
            </div>
          </section>
        ) : null}

        {/* Older / newer */}
        <div className="mt-space-xl">
          <PrevNextNav older={post.older} newer={post.newer} />
        </div>
      </article>
    </div>
  );
}
