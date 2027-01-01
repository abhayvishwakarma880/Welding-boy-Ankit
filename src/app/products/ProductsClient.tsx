"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import ProductsGrid from "./ProductsGrid";
import CustomFabrication from "./CustomFabrication";
import WhyOurProducts from "./WhyOurProducts";
import ProductCTA from "./ProductCTA";
import { getProducts } from "@/apis/products";
import useCategoryStore from "@/store/useCategoryStore";
import type { ServerCategory, ServerProduct } from "@/lib/serverApi";

export type Product = Omit<ServerProduct, "relatedProducts"> & {
  relatedProducts?: unknown[];
};

type Props = {
  initialProducts: ServerProduct[];
  initialTotalProducts: number;
  initialTotalPages: number;
  initialCategoryId: string;
  initialCategories: ServerCategory[];
  initialSearch: string;
  hasInitialData: boolean;
};

export default function ProductsClient({
  initialProducts,
  initialTotalProducts,
  initialTotalPages,
  initialCategoryId,
  initialCategories,
  initialSearch,
  hasInitialData,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { categories: storeCategories } = useCategoryStore() as {
    categories: ServerCategory[];
  };

  const categories =
    storeCategories.length > 0 ? storeCategories : initialCategories;

  const activeCategory = searchParams.get("category") || "All";
  const search = searchParams.get("search") || "";

  const [products, setProducts] = useState<ServerProduct[]>(initialProducts);
  const [totalProducts, setTotalProducts] = useState(initialTotalProducts);
  const [loading, setLoading] = useState(!hasInitialData);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);

  const isFirstRender = useRef(true);

  const loadMoreProducts = useCallback(
    async (catId: string, pg: number, q: string) => {
      try {
        setLoading(true);
        const categoryParam = catId === "All" ? "" : catId;
        const res = await getProducts({
          page: pg,
          limit: 12,
          category: categoryParam,
          search: q,
          isActive: "true",
        });
        setProducts((prev) => [...prev, ...(res.data || [])]);
        setTotalProducts(res.pagination?.total ?? 0);
        setTotalPages(res.pagination?.totalPages || 1);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Refetch when URL query params change (Navbar / MobileDrawer / category chip / Back button)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      const matchesServer =
        hasInitialData &&
        activeCategory === (initialCategoryId || "All") &&
        search === initialSearch;
      if (matchesServer) return;
    }

    let cancelled = false;
    const categoryParam = activeCategory === "All" ? "" : activeCategory;

    getProducts({
      page: 1,
      limit: 12,
      category: categoryParam,
      search,
      isActive: "true",
    })
      .then((res) => {
        if (cancelled) return;
        const data = res.data || [];
        setProducts(data);
        setTotalProducts(res.pagination?.total ?? data.length);
        setTotalPages(res.pagination?.totalPages || 1);
        setPage(1);
      })
      .catch(() => {
        if (cancelled) return;
        setProducts([]);
        setTotalProducts(0);
        setTotalPages(1);
        setPage(1);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeCategory,
    search,
    hasInitialData,
    initialCategoryId,
    initialSearch,
  ]);

  const updateUrl = useCallback(
    (nextCat: string, nextSearch: string) => {
      const params = new URLSearchParams();
      if (nextCat && nextCat !== "All") params.set("category", nextCat);
      if (nextSearch) params.set("search", nextSearch);
      const query = params.toString();
      setLoading(true);
      router.replace(query ? `/products?${query}` : "/products", {
        scroll: false,
      });
    },
    [router]
  );

  const handleCategoryChange = (catId: string) => {
    if (catId === activeCategory) return;
    updateUrl(catId, search);
  };

  const handleSearch = (q: string) => {
    if (q === search) return;
    updateUrl(activeCategory, q);
  };

  const handleLoadMore = () => {
    const next = page + 1;
    setPage(next);
    loadMoreProducts(activeCategory, next, search);
  };

  const activeCategoryName =
    activeCategory !== "All"
      ? categories.find((c) => c._id === activeCategory)?.name || null
      : null;

  return (
    <main>
      {/* Breadcrumb strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-3">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 overflow-x-auto scrollbar-hide whitespace-nowrap"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-brand transition-colors"
            >
              <Home className="w-3.5 h-3.5 shrink-0" />
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            {activeCategoryName ? (
              <>
                <Link
                  href="/products"
                  className="hover:text-brand transition-colors"
                >
                  Products
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-semibold text-brand" aria-current="page">
                  {activeCategoryName}
                </span>
              </>
            ) : (
              <span className="font-semibold text-brand" aria-current="page">
                Products
              </span>
            )}
          </nav>
        </div>
      </div>

      <ProductsGrid
        key={search}
        products={products}
        totalProducts={totalProducts}
        loading={loading}
        page={page}
        totalPages={totalPages}
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
        search={search}
        onSearch={handleSearch}
        onLoadMore={handleLoadMore}
      />
      <CustomFabrication />
      <WhyOurProducts />
      <ProductCTA />
    </main>
  );
}
