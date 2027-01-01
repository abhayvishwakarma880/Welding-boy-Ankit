import type { Metadata } from "next";
import dynamic from "next/dynamic";
import HeroSliderWrapper from "./home/HeroSliderWrapper";
import HomeProducts from "./home/HomeProducts";
import ServiceSection from "./home/services";
import WhyChoose from "./home/whyChoose";
import {
  SITE_URL,
  fetchActiveCategoriesServer,
  fetchActiveProductsServer,
  fetchActiveVideosServer,
} from "@/lib/serverApi";

// Below-fold sections — lazy loaded for faster initial load
const RecentSideWork = dynamic(() => import("./home/recentSideWork"));
const AboutSection = dynamic(() => import("./home/about"));
const Banner = dynamic(() => import("./home/banner"));
const CTABanner = dynamic(() => import("./home/ctaBanner"));
const VideoSection = dynamic(() => import("./home/videoSection"));
const LatestArticles = dynamic(() => import("./home/latestArticles"));
const FounderSection = dynamic(() => import("./home/founderSection"));
const FAQSection = dynamic(() => import("./home/faqSection"));

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Vishwakarma Welding | Welding & Fabrication Services in Kushinagar",
  description:
    "Professional welding, metal fabrication, gate manufacturing, grill installation and custom fabrication services in Kushinagar, Uttar Pradesh.",
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
  },
  keywords: [
    "welding services khadda",
    "welder in kushinagar",
    "gate fabrication khadda",
    "steel welding kushinagar",
    "grill fabrication khadda",
    "metal fabrication kushinagar",
  ],
  openGraph: {
    title:
      "Shree Vishwakarma Welding Shop | Welding & Fabrication Services in Kushinagar",
    description:
      "Professional welding, metal fabrication, gate manufacturing, grill installation and custom fabrication services in Kushinagar, Uttar Pradesh.",
    url: SITE_URL,
  },
};

export default async function Home() {
  const [categories, productsRes, videosRes] = await Promise.all([
    fetchActiveCategoriesServer(),
    fetchActiveProductsServer({ page: 1, limit: 8 }),
    fetchActiveVideosServer({ page: 1, limit: 6 }),
  ]);

  const itemListJsonLd =
    productsRes.data.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Popular Welding & Fabrication Products",
          itemListElement: productsRes.data.map((p, index) => ({
            "@type": "ListItem",
            position: index + 1,
            url: `${SITE_URL}/product/${p.slug || p._id}`,
            name: p.name,
          })),
        }
      : null;

  return (
    <main className="min-h-screen">
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}
      <HeroSliderWrapper />
      <HomeProducts
        initialProducts={productsRes.data}
        initialCategories={categories}
      />
      <ServiceSection />
      <WhyChoose />
      <RecentSideWork />
      <AboutSection />
      <Banner />
      <CTABanner />
      <VideoSection
        initialVideos={videosRes.data.filter((v) => Boolean(v.video?.url))}
        hasInitialData={videosRes.ok}
      />
      <LatestArticles />
      <FounderSection />
      <FAQSection />
    </main>
  );
}
