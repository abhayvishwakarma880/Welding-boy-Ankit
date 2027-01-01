import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import GalleryGrid from "./GalleryGrid";
import { SITE_URL, fetchActiveGalleryServer } from "@/lib/serverApi";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Welding & Fabrication Project Gallery",
  description:
    "Dekhiye hamare completed welding, gate fabrication, window grill, staircase railing aur industrial projects ki gallery. Kushinagar, Uttar Pradesh mein best welding work.",
  keywords: [
    "welding project gallery khadda",
    "gate fabrication photos kushinagar",
    "window grill work khadda",
    "staircase railing fabrication",
    "steel gate design kushinagar",
    "welding work photos uttar pradesh",
    "metal fabrication gallery",
    "industrial welding work khadda",
  ],
  alternates: {
    canonical: `${SITE_URL}/gallery`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Welding & Fabrication Project Gallery | Vishwakarma Welding Works",
    description:
      "Hamare completed welding, gate, grill aur industrial projects ki gallery dekhiye — Khadda, Kushinagar, UP.",
    url: `${SITE_URL}/gallery`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Welding & Fabrication Project Gallery | Vishwakarma Welding Works",
    description:
      "Hamare completed welding, gate, grill aur industrial projects ki gallery dekhiye — Khadda, Kushinagar, UP.",
  },
};

export default async function GalleryPage() {
  const galleryRes = await fetchActiveGalleryServer({ page: 1, limit: 24 });
  const items = galleryRes.data.filter((item) => Boolean(item.image?.url));

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Gallery",
        item: `${SITE_URL}/gallery`,
      },
    ],
  };

  const galleryJsonLd =
    items.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ImageGallery",
          name: "Vishwakarma Welding Works — Project Gallery",
          description:
            "Welding, gate fabrication, window grill, staircase railing aur industrial projects ki gallery — Khadda, Kushinagar, UP.",
          url: `${SITE_URL}/gallery`,
          image: items.map((item) => ({
            "@type": "ImageObject",
            contentUrl: item.image.url,
          })),
          author: {
            "@type": "LocalBusiness",
            name: "Vishwakarma Welding Works",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Khadda",
              addressRegion: "Uttar Pradesh",
              addressCountry: "IN",
            },
          },
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {galleryJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(galleryJsonLd) }}
        />
      )}

      <main className="min-h-screen bg-slate-50">
        {/* Single Breadcrumb Strip */}
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-3">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap"
            >
              <Link
                href="/"
                className="inline-flex items-center gap-1 hover:text-brand transition-colors"
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-brand" aria-current="page">
                Gallery
              </span>
            </nav>
          </div>
        </div>

        <h1 className="sr-only">
          Welding &amp; Fabrication Project Gallery — Vishwakarma Welding Works
        </h1>

        <GalleryGrid
          initialItems={items}
          initialTotalPages={galleryRes.pagination.totalPages || 1}
          hasInitialData={galleryRes.ok}
        />
      </main>
    </>
  );
}
