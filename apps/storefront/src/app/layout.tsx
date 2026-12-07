import type { Metadata } from "next";
import Link from "next/link";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { splitKeywords } from "@annaadhya/utils/seo";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { WishlistProvider } from "@/lib/wishlist";
import { AuthProvider } from "@/lib/auth";
import { getPublicSettings } from "@/lib/api";
import { HoneyBeeCursor } from "@/components/honey-bee-cursor";

// Self-hosted at build time (OFL licensed) — no runtime font CDN requests.
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

/** Approved design defaults — used whenever the owner's SEO console fields
 *  (Admin → SEO) are blank or the settings API is unreachable (build/preview). */
const DEFAULT_TITLE = "Annaadhya Products — Honey, Dry Fruits & Kesar";
const DEFAULT_DESCRIPTION =
  "Premium-quality honey, dry fruits and kesar at reasonable prices. Packed for Indian homes with every claim verified before publication.";

/** Site-wide metadata defaults from Admin → SEO (settings singleton, `seo`
 *  group). getPublicSettings is null-safe, cached 120s and tag-revalidated on
 *  admin saves, so this never blocks a render on a slow/unreachable API.
 *  Pages that define their own metadata still win over these defaults; every
 *  page without its own keywords inherits the site-wide keyword list. */
export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const seo = settings?.seo;
  const title = seo?.metaTitle?.trim() || DEFAULT_TITLE;
  const description = seo?.metaDescription?.trim() || DEFAULT_DESCRIPTION;
  const keywords = splitKeywords(seo?.keywords);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
    title: {
      default: title,
      template: "%s | Annaadhya Products",
    },
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    openGraph: {
      type: "website",
      siteName: "Annaadhya Products",
      title,
      description,
    },
  };
}

/** Root shell only — fonts + providers. Page chrome lives in the route groups:
 *  (shop) renders the full storefront header/footer for browsing surfaces;
 *  (checkout) renders the focused secure-checkout chrome from the approved
 *  Stitch design (logo + return-to-cart + secure pill, minimal footer). */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${jakarta.variable}`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      </head>
      <body className="flex min-h-screen flex-col">
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>{children}</WishlistProvider>
          </CartProvider>
        </AuthProvider>
        {/* Global pointer companion — mounts once, renders nothing on touch
            devices or when reduced motion is preferred. */}
        <HoneyBeeCursor />
        <noscript>
          <p className="p-4 text-center text-sm">
            Some features need JavaScript. Browse our <Link href="/shop">catalogue</Link> anytime.
          </p>
        </noscript>
      </body>
    </html>
  );
}
