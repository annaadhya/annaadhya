/**
 * /blog — The Annaadhya Journal (customer-facing homepage).
 *
 * Editorial canvas in the storefront's own language: ivory canvas, Playfair
 * headlines, gold hairlines, arch-framed featured story. Everything is dynamic:
 * the featured hero, latest grid, most-read list and category chips all come
 * from the API (published articles only — drafts and future-scheduled posts
 * never reach this page).
 *
 * URL params (?q=, ?category=, ?tag=) flip the page into filtered-results mode
 * with the same design, so search and category browsing share one surface and
 * stay crawl-friendly (each category also has its own /blog/category/{slug}).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { getBlogHome, getBlogPosts } from "@/lib/api";
import { NewsletterForm } from "@/components/newsletter-form";
import { IconSearch, IconTrendingUp } from "@/components/icons";
import { ArticleGrid, FeaturedStory, PopularList, SectionHeading } from "@/components/blog/blog-ui";
import { LoadMore } from "@/components/blog/blog-client";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "The Journal — stories from the source",
    description:
      "Honey, kesar, dry fruits and the traditions around them — harvest notes, recipes, Ayurvedic wisdom and buying guides from the Annaadhya family in Meerut.",
    alternates: { canonical: "/blog" },
    openGraph: {
      title: "The Annaadhya Journal",
      description: "Stories from the source — honey, kesar, dry fruits and traditional Indian wisdom.",
      type: "website",
      siteName: "Annaadhya Products",
    },
  };
}

interface Props {
  searchParams: Promise<{ q?: string; category?: string; tag?: string }>;
}

export default async function BlogHomePage({ searchParams }: Props) {
  const sp = await searchParams;
  const search = sp.q?.trim() ?? "";
  const category = sp.category?.trim() ?? "";
  const tag = sp.tag?.trim() ?? "";
  const filtering = Boolean(search || category || tag);

  /* --------------------------- filtered-results mode --------------------------- */
  if (filtering) {
    const result = await getBlogPosts(new URLSearchParams({ search, category, tag, pageSize: "9", page: "1" }));
    const items = result?.items ?? [];
    return (
      <div className="bg-ivory">
        <div className="mx-auto max-w-7xl px-margin-mobile py-space-xl lg:px-margin">
          <BlogHero compact={filtering} />
          <div className="mt-space-lg flex flex-wrap items-center gap-2">
            <span className="text-label-sm font-bold uppercase tracking-widest text-outline">Filters</span>
            {search ? <FilterChip label={`Search: “${search}”`} href="/blog" /> : null}
            {tag ? <FilterChip label={`Tag: ${tag}`} href="/blog" /> : null}
            {category ? <FilterChip label="Category" href="/blog" clear /> : null}
            <Link href="/blog" className="text-label-md font-semibold text-primary underline-offset-2 hover:underline">
              Clear all
            </Link>
          </div>
          {items.length > 0 ? (
            <>
              <p className="mb-space-md text-body-sm text-umber-soft">
                {result?.total ?? 0} article{(result?.total ?? 0) === 1 ? "" : "s"} found
              </p>
              <ArticleGrid posts={items} />
              {result?.hasMore ? <LoadMore query={{ search, category, tag }} nextPage={2} /> : null}
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-outline-variant/60 bg-soft-cream px-space-lg py-space-xl text-center">
              <p className="font-display text-xl font-semibold text-primary">Nothing here yet</p>
              <p className="mx-auto mt-2 max-w-md text-body-sm text-umber-soft">
                No published articles match this search. Try a broader term — or browse the categories above.
              </p>
              <Link href="/blog" className="btn-outline mt-space-md inline-flex px-space-lg text-label-lg">
                Browse all stories
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ------------------------------ journal homepage ----------------------------- */
  const home = await getBlogHome();

  return (
    <div className="bg-ivory">
      <div className="mx-auto max-w-7xl px-margin-mobile py-space-xl lg:px-margin">
        <BlogHero compact={false} />

        {/* Category browse chips + search */}
        <div className="mt-space-xl flex flex-col gap-space-md rounded-xl border border-line-warm/60 bg-soft-cream p-space-md sm:flex-row sm:items-center sm:justify-between">
          <nav aria-label="Journal categories" className="flex flex-wrap gap-2">
            <Link
              href="/blog"
              className="rounded-full bg-primary px-space-md py-2 text-label-md text-on-primary transition-colors"
              aria-current="page"
            >
              All stories
            </Link>
            {(home?.categories ?? []).map((c) => (
              <Link
                key={c.id}
                href={`/blog/category/${c.slug}`}
                className="rounded-full bg-surface-container px-space-md py-2 text-label-md text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
              >
                {c.name}
                {c.articleCount > 0 ? <span className="ml-1.5 text-[0.625rem] font-bold text-outline">{c.articleCount}</span> : null}
              </Link>
            ))}
          </nav>
          <form action="/blog" method="get" role="search" className="relative sm:w-72">
            <IconSearch size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" />
            <input
              type="search"
              name="q"
              placeholder="Search the Journal…"
              aria-label="Search the Journal"
              className="h-11 w-full rounded-full bg-surface-container-lowest pl-10 pr-4 text-body-sm text-on-surface shadow-[0_0_0_1px_rgba(217,193,194,0.7)] placeholder:text-on-surface-variant focus:shadow-[0_0_0_2px_#541620] focus:outline-none"
            />
          </form>
        </div>

        {/* Featured story */}
        {home?.featured ? (
          <section className="mt-space-xl" aria-label="Featured story">
            <FeaturedStory post={home.featured} />
          </section>
        ) : null}

        {/* Latest — when a featured story exists it is page-1 row 0, so the grid
            shows 8 more and LoadMore continues from page 2 with no overlap. */}
        {home && home.latest.length > 0 ? (
          <section className="mt-space-xl" aria-label="Latest articles">
            <SectionHeading eyebrow="Fresh from the harvest" title="Latest articles" />
            <ArticleGrid posts={home.featured ? home.latest.slice(0, 8) : home.latest} />
            {home.totalPublished > 9 ? <LoadMore query={{}} nextPage={2} /> : null}
          </section>
        ) : null}

        {/* Most read */}
        {home && home.popular.length > 0 ? (
          <section className="mt-space-xl" aria-label="Most read articles">
            <div className="rounded-xl border border-line-warm/60 bg-soft-cream p-space-lg">
              <div className="mb-space-lg flex items-center gap-2">
                <IconTrendingUp size={18} className="text-on-tertiary-container" />
                <p className="text-label-sm font-bold uppercase tracking-widest text-primary-container">Most read this season</p>
              </div>
              <PopularList posts={home.popular} />
            </div>
          </section>
        ) : null}

        {/* Empty state when the Journal is brand new */}
        {home && home.totalPublished === 0 ? (
          <div className="mt-space-xl rounded-xl border border-dashed border-outline-variant/60 bg-soft-cream px-space-lg py-space-xl text-center">
            <p className="font-display text-2xl font-semibold text-primary">The first story is being written</p>
            <p className="mx-auto mt-2 max-w-md text-body-md text-umber-soft">
              Our Journal launches with the next harvest. Meanwhile, the shop is stocked — have a look around.
            </p>
            <Link href="/shop" className="btn-primary mt-space-md inline-flex px-space-lg text-label-lg">
              Shop the collection
            </Link>
          </div>
        ) : null}

        {/* Newsletter — backed by the real subscribe API (Admin → Reports → Newsletter subscribers) */}
        <section className="mt-space-xl rounded-xl border border-gold-deep/30 bg-surface-container px-space-lg py-space-xl text-center" aria-label="Newsletter">
          <p className="text-label-sm font-bold uppercase tracking-widest text-primary-container">Letters from the hive</p>
          <h2 className="font-display mx-auto mt-space-xs max-w-xl text-headline-lg-mobile font-semibold tracking-tight text-primary lg:text-headline-md">
            Slow reading for slow food — one letter a month
          </h2>
          <p className="mx-auto mt-space-xs max-w-lg text-body-md text-umber-soft">
            Harvest notes, recipes and first access to limited batches. No spam — we write only when the season gives us something.
          </p>
          <div className="mt-space-lg">
            <NewsletterForm variant="hero" source="blog-journal" />
          </div>
        </section>
      </div>
    </div>
  );
}

/** Shared hero — full editorial version on the homepage, compact when filtering. */
function BlogHero({ compact }: { compact: boolean }) {
  if (compact) {
    return (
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
          <li className="text-on-surface">Search</li>
        </ol>
      </nav>
    );
  }
  return (
    <header className="mx-auto max-w-3xl text-center">
      <p className="flex items-center justify-center gap-2">
        <span aria-hidden className="h-px w-8 bg-on-tertiary-container" />
        <span className="text-label-sm font-bold uppercase tracking-widest text-on-tertiary-container">The Annaadhya Journal</span>
        <span aria-hidden className="h-px w-8 bg-on-tertiary-container" />
      </p>
      <h1 className="font-display mt-space-sm text-display-lg-mobile font-semibold tracking-tight text-primary lg:text-display-lg">
        Stories from the source
      </h1>
      <p className="mx-auto mt-space-md max-w-xl text-body-lg leading-relaxed text-umber-soft">
        Honey, kesar, dry fruits and the traditions around them — harvest notes, kitchen wisdom and
        buying guides from our family to yours.
      </p>
    </header>
  );
}

function FilterChip({ label, href, clear = false }: { label: string; href: string; clear?: boolean }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed px-3 py-1.5 text-label-md font-semibold text-on-primary-fixed transition-colors hover:bg-primary hover:text-on-primary"
    >
      {label}
      <span aria-hidden>{clear ? "×" : "×"}</span>
    </Link>
  );
}
