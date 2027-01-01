import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import ProductDetailClient from "./ProductDetailClient";
import { SITE_URL, fetchProductBySlugServer } from "@/lib/serverApi";

export const revalidate = 60;

const stripHtml = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlugServer(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const canonicalSlug = product.slug || product._id;
  const canonicalUrl = `${SITE_URL}/product/${canonicalSlug}`;
  const rawDesc =
    product.description ||
    product.aboutThisProduct ||
    `${product.name} — custom welding and metal fabrication product by Vishwakarma Welding Works in Kushinagar.`;
  const description = stripHtml(rawDesc);
  const ogImages = product.mainImage?.url
    ? [{ url: product.mainImage.url, alt: product.name }]
    : undefined;

  return {
    title: product.name,
    description,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      url: canonicalUrl,
      images: ogImages,
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description,
      images: product.mainImage?.url ? [product.mainImage.url] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProductBySlugServer(slug);

  if (!product) notFound();

  // Redirect MongoDB ObjectId URLs permanently (308) to the canonical SEO slug URL
  if (product.slug && slug !== product.slug) {
    permanentRedirect(`/product/${product.slug}`);
  }

  const canonicalUrl = `${SITE_URL}/product/${product.slug || product._id}`;
  const finalPrice =
    product.finalPrice ??
    product.price - (product.price * (product.discount || 0)) / 100;
  const images = [
    product.mainImage?.url,
    ...(product.galleryImages || []).map((g) => g?.url),
  ].filter(Boolean);

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: stripHtml(
      product.description || product.aboutThisProduct || product.name
    ),
    image: images,
    sku: product._id,
    url: canonicalUrl,
    category: product.category?.name,
    brand: {
      "@type": "Brand",
      name: "Vishwakarma Welding Works",
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "INR",
      price: finalPrice,
      availability: "https://schema.org/InStock",
      seller: {
        "@type": "Organization",
        name: "Vishwakarma Welding Works",
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Products",
        item: `${SITE_URL}/products`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: product.name,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient product={product} />
    </>
  );
}
