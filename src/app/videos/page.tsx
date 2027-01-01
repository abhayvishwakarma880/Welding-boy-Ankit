import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import VideosClient from "./VideosClient";
import { SITE_URL, fetchActiveVideosServer } from "@/lib/serverApi";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Welding & Fabrication Work Videos",
  description:
    "Dekhiye Shree Vishwakarma Welding Shop ke real welding aur fabrication kaam ke videos — steel gate manufacturing, window grill, staircase railing, industrial welding — Khadda, Kushinagar, Uttar Pradesh.",
  keywords: [
    "welding work video khadda",
    "fabrication video kushinagar",
    "steel gate manufacturing video",
    "window grill work video khadda",
    "welding shop kushinagar video",
    "metal fabrication video uttar pradesh",
    "iron gate welding video khadda",
    "industrial welding video kushinagar",
  ],
  alternates: {
    canonical: `${SITE_URL}/videos`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Welding & Fabrication Work Videos | Vishwakarma Welding Works",
    description:
      "Real welding aur fabrication kaam ke videos — gate manufacturing, grill work, staircase railing — Khadda, Kushinagar, UP.",
    url: `${SITE_URL}/videos`,
    type: "website",
    images: [
      {
        url: `${SITE_URL}/images/sliders/hero-welding-services-khadda.webp`,
        width: 1200,
        height: 630,
        alt: "Vishwakarma Welding Works — Welding & Fabrication Videos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Welding & Fabrication Work Videos | Vishwakarma Welding Works",
    description:
      "Real welding aur fabrication kaam ke videos — gate manufacturing, grill work — Khadda, Kushinagar, UP.",
    images: [`${SITE_URL}/images/sliders/hero-welding-services-khadda.webp`],
  },
};

export default async function VideosPage() {
  const videosRes = await fetchActiveVideosServer({ page: 1, limit: 12 });
  const videos = videosRes.data.filter((v) => Boolean(v.video?.url));

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Videos",
        item: `${SITE_URL}/videos`,
      },
    ],
  };

  const videoGalleryJsonLd =
    videos.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "VideoGallery",
          name: "Vishwakarma Welding Works — Welding & Fabrication Videos",
          description:
            "Steel gate manufacturing, window grill, staircase railing aur industrial welding ke real work videos — Khadda, Kushinagar, Uttar Pradesh.",
          url: `${SITE_URL}/videos`,
          author: {
            "@type": "LocalBusiness",
            name: "Shree Vishwakarma Welding Shop",
            url: SITE_URL,
            address: {
              "@type": "PostalAddress",
              addressLocality: "Khadda",
              addressRegion: "Uttar Pradesh",
              addressCountry: "IN",
            },
          },
          video: videos.map((v, i) => ({
            "@type": "VideoObject",
            name: `Vishwakarma Welding Work Video ${i + 1}`,
            description:
              "Real welding and metal fabrication work by Shree Vishwakarma Welding Shop, Khadda, Kushinagar.",
            thumbnailUrl: `${SITE_URL}/images/sliders/hero-welding-services-khadda.webp`,
            contentUrl: v.video.url,
            uploadDate: v.createdAt || "2025-01-01",
            publisher: {
              "@type": "Organization",
              name: "Shree Vishwakarma Welding Shop",
              url: SITE_URL,
            },
          })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {videoGalleryJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(videoGalleryJsonLd),
          }}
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
                Videos
              </span>
            </nav>
          </div>
        </div>

        <h1 className="sr-only">
          Welding &amp; Fabrication Work Videos — Vishwakarma Welding Works
        </h1>

        <VideosClient
          initialVideos={videos}
          initialTotalVideos={videosRes.pagination.total || videos.length}
          initialTotalPages={videosRes.pagination.totalPages || 1}
          hasInitialData={videosRes.ok}
        />
      </main>
    </>
  );
}
