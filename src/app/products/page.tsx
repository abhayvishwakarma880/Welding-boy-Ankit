import { Suspense } from "react";
import type { Metadata } from "next";
import ProductsClient from "./ProductsClient";
import {
  SITE_URL,
  fetchActiveCategoriesServer,
  fetchActiveProductsServer,
} from "@/lib/serverApi";

export type { Product } from "./ProductsClient";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Welding & Fabrication Products | Gates, Grills, Railings & Sheds",
  description:
    "Explore custom iron and steel gates, safety grills, staircase railings, parking sheds, security doors, and heavy-duty fabrication products in Kushinagar.",
  alternates: {
    canonical: `${SITE_URL}/products`,
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Welding & Fabrication Products | Vishwakarma Welding Works",
    description:
      "Durable gates, grills, railings, sheds, and custom metal fabrication products built to order.",
    url: `${SITE_URL}/products`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Welding & Fabrication Products | Vishwakarma Welding Works",
    description:
      "Durable gates, grills, railings, sheds, and custom metal fabrication products built to order.",
  },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}) {
  const params = await searchParams;
  const categoryId = typeof params.category === "string" ? params.category : "";
  const search = typeof params.search === "string" ? params.search.trim() : "";

  const [categories, productsRes] = await Promise.all([
    fetchActiveCategoriesServer(),
    fetchActiveProductsServer({
      page: 1,
      limit: 12,
      category: categoryId,
      search,
    }),
  ]);

  const itemListJsonLd =
    productsRes.data.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Welding & Fabrication Products",
          url: `${SITE_URL}/products`,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: productsRes.data.map((p, index) => ({
              "@type": "ListItem",
              position: index + 1,
              url: `${SITE_URL}/product/${p.slug || p._id}`,
              name: p.name,
            })),
          },
        }
      : null;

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
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}
      <Suspense fallback={null}>
        <ProductsClient
          initialProducts={productsRes.data}
          initialTotalProducts={productsRes.pagination.total || productsRes.data.length}
          initialTotalPages={productsRes.pagination.totalPages || 1}
          initialCategoryId={categoryId || "All"}
          initialCategories={categories}
          initialSearch={search}
          hasInitialData={productsRes.ok}
        />
      </Suspense>
    </>
  );
}
