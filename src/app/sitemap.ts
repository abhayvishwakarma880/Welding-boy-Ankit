import type { MetadataRoute } from "next";
import { SERVICES } from "@/app/services/servicesData";
import { GALLERY_ITEMS } from "@/app/gallery/galleryData";
import { articles } from "@/app/blogs/blogData";
import { VIDEOS } from "@/app/videos/videosData";
import {
  fetchAllActiveProductsForSitemap,
  fetchAllActiveGalleryForSitemap,
  fetchActiveVideosServer,
} from "@/lib/serverApi";

const BASE_URL = "https://vishwakarmawelding.in";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date().toISOString();

  // ── Static pages ─────────────────────────────────────────────
  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL,              lastModified: now, changeFrequency: "weekly",  priority: 1.0 },
    { url: `${BASE_URL}/about`,   lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE_URL}/services`,lastModified: now, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE_URL}/gallery`, lastModified: now, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE_URL}/videos`,  lastModified: now, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE_URL}/blogs`,   lastModified: now, changeFrequency: "weekly",  priority: 0.8 },
    { url: `${BASE_URL}/products`,lastModified: now, changeFrequency: "weekly",  priority: 0.8 },
    { url: `${BASE_URL}/reviews`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  // ── Service pages ─────────────────────────────────────────────
  const servicePages: MetadataRoute.Sitemap = SERVICES.map((s) => ({
    url: `${BASE_URL}/services/${s.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // ── Gallery page with dynamic DB images (Google Images indexing) ──
  const dbGallery = await fetchAllActiveGalleryForSitemap();
  const galleryImages =
    dbGallery.length > 0
      ? dbGallery.map((g) => g.image.url).filter(Boolean)
      : GALLERY_ITEMS.map((g) => `${BASE_URL}${g.image}`);
  const galleryPages: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/gallery`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      images: galleryImages,
    },
  ];

  // ── Blog / Article pages ──────────────────────────────────────
  const blogPages: MetadataRoute.Sitemap = articles.map((a) => ({
    url: `${BASE_URL}/blog/${a.slug}`,
    lastModified: a.isoDate,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  // ── Video page with dynamic DB videos (Google Video indexing) ──
  const dbVideosRes = await fetchActiveVideosServer({ page: 1, limit: 100 });
  const sitemapVideos =
    dbVideosRes.data.length > 0
      ? dbVideosRes.data
          .filter((v) => Boolean(v.video?.url))
          .map((v, i) => ({
            title: `Vishwakarma Welding Work Video ${i + 1}`,
            description:
              "Real welding and metal fabrication work by Shree Vishwakarma Welding Shop, Khadda, Kushinagar.",
            content_loc: v.video.url,
            thumbnail_loc: `${BASE_URL}/images/sliders/hero-welding-services-khadda.webp`,
          }))
      : VIDEOS.map((v) => ({
          title: v.title,
          description: v.description,
          content_loc: `${BASE_URL}${v.src}`,
          thumbnail_loc: `${BASE_URL}/images/gallery/tin-Shade.webp`,
        }));
  const videoPages: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/videos`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      videos: sitemapVideos,
    },
  ];

  // ── Dynamic product pages (all active products) ────────────────
  const activeProducts = await fetchAllActiveProductsForSitemap();
  const productPages: MetadataRoute.Sitemap = activeProducts.map((p) => ({
    url: `${BASE_URL}/product/${p.slug || p._id}`,
    lastModified: p.updatedAt || p.createdAt || now,
    changeFrequency: "weekly",
    priority: 0.8,
    images: p.mainImage?.url ? [p.mainImage.url] : undefined,
  }));

  return [
    ...staticPages,
    ...servicePages,
    ...productPages,
    ...galleryPages,
    ...blogPages,
    ...videoPages,
  ];
}
