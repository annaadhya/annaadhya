/**
 * /blog/category/[slug] — browse the Journal by editorial category.
 * Same design language as the Journal homepage with the category's identity in
 * the hero; results come from the public posts endpoint (published only).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBlogCategories, getBlogPosts } from "@/lib/api";
import { ArticleGrid, SectionHeading } from "@/components/blog/blog-ui";
import { LoadMore } from "@/components/blog/blog-client";

export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getBlogCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return { title: "Category not found" };
  return {
    title: `${category.name} — The Journal`,
    description:
      category.description ??
      `Articles filed under ${category.name} in the Annaadhya Journal — harvest notes, recipes and traditional wisdom.`,
    alternates: { canonical: `/blog/category/${category.slug}` },
    openGraph: {
      title: `${category.name} — The Annaadhya Journal`,
      description: category.description ?? `Articles filed under ${category.name}.`,
      type: "website",
      siteName: "Annaadhya Products",
    },
  };
}

export default async function BlogCategoryPage({ params }: Props) {
  const { slug } = await params;
  const categories = await getBlogCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const result = await getBlogPosts(new URLSearchParams({ category: slug, pageSize: "9", page: "1" }));
  const items = result?.items ?? [];

  return (
    <div className="bg-ivory">
      <div className="mx-auto max-w-7xl px-margin-mobile py-space-xl lg:px-margin">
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
            <li aria-hidden>/</li>
            <li className="text-on-surface">{category.name}</li>
          </ol>
        </nav>

        <header className="mx-auto max-w-3xl text-center">
          <p className="flex items-center justify-center gap-2">
            <span aria-hidden className="h-px w-8 bg-on-tertiary-container" />
            <span className="text-label-sm font-bold uppercase tracking-widest text-on-tertiary-container">Journal category</span>
            <span aria-hidden className="h-px w-8 bg-on-tertiary-container" />
          </p>
          <h1 className="font-display mt-space-sm text-display-md-mobile font-semibold tracking-tight text-primary lg:text-display-md">
            {category.name}
          </h1>
          {category.description ? (
            <p className="mx-auto mt-space-sm max-w-xl text-body-lg leading-relaxed text-umber-soft">{category.description}</p>
          ) : null}
          <p className="mt-space-xs text-label-md text-outline">
            {category.articleCount} article{category.articleCount === 1 ? "" : "s"}
          </p>
        </header>

        {/* Sibling categories */}
        <nav aria-label="Journal categories" className="mt-space-lg flex flex-wrap justify-center gap-2">
          <Link
            href="/blog"
            className="rounded-full bg-surface-container px-space-md py-2 text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
          >
            All stories
          </Link>
          {categories
            .filter((c) => c.slug !== category.slug)
            .map((c) => (
              <Link
                key={c.id}
                href={`/blog/category/${c.slug}`}
                className="rounded-full bg-surface-container px-space-md py-2 text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
              >
                {c.name}
              </Link>
            ))}
        </nav>

        <div className="mt-space-xl">
          {items.length > 0 ? (
            <>
              <SectionHeading eyebrow=" Filed under this category" title="All articles" />
              <ArticleGrid posts={items} />
              {result?.hasMore ? <LoadMore query={{ category: slug }} nextPage={2} /> : null}
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-outline-variant/60 bg-soft-cream px-space-lg py-space-xl text-center">
              <p className="font-display text-xl font-semibold text-primary">Nothing here yet</p>
              <p className="mx-auto mt-2 max-w-md text-body-sm text-umber-soft">
                No published stories in this category so far — check the other shelves of the Journal.
              </p>
              <Link href="/blog" className="btn-outline mt-space-md inline-flex px-space-lg text-label-lg">
                Browse all stories
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
