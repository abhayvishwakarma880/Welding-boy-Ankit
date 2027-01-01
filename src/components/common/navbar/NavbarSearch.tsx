"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  X,
  Loader2,
  Package,
  Wrench,
  Hammer,
  FileText,
  ImageIcon,
  Tag,
  ArrowRight,
} from "lucide-react";
import { getProducts } from "@/apis/products";
import { getRecentSideWorks } from "@/apis/recentSideWorks";
import { getBlogs } from "@/apis/blogs";
import { getGallery } from "@/apis/gallery";
import useCategoryStore from "@/store/useCategoryStore";
import { SERVICES } from "@/app/services/servicesData";
import { articles } from "@/app/blogs/blogData";
import { GALLERY_ITEMS } from "@/app/gallery/galleryData";
import { fuzzyFilter } from "@/lib/fuzzySearch";

type SearchVariant = "desktop" | "compact" | "mobile" | "drawer";

interface CategoryItem {
  _id: string;
  name: string;
}

interface ProductItem {
  _id: string;
  slug?: string;
  name: string;
  description?: string;
  price?: number;
  discount?: number;
  finalPrice?: number;
  mainImage?: { url: string };
  category?: { _id: string; name: string } | null;
}

interface SideWorkItem {
  _id: string;
  slug: string;
  title: string;
  shortDescription?: string;
  coverImage?: { url: string };
  location?: { district?: string; state?: string };
  servicesUsed?: string[];
}

interface BlogItem {
  id: string;
  slug: string;
  title: string;
  category?: string;
  description?: string;
  image?: string;
  tags?: string[];
  source: "db" | "article";
}

interface GalleryResultItem {
  id: string;
  title: string;
  category?: string;
  description?: string;
  image?: string;
}

// Module-level caches so typo fallback & gallery search stay super fast
let cachedProducts: ProductItem[] | null = null;
let cachedSideWorks: SideWorkItem[] | null = null;
let cachedDbBlogs: BlogItem[] | null = null;
let cachedDbGallery: GalleryResultItem[] | null = null;
let cacheFetchPromise: Promise<void> | null = null;

type RawCategory = string | { _id?: string; name?: string } | null | undefined;
type RawImage = string | { url?: string; publicId?: string } | null | undefined;

interface RawDbBlog {
  _id: string;
  slug?: string;
  title: string;
  category?: RawCategory;
  excerpt?: string;
  description?: string;
  coverImage?: RawImage;
  image?: RawImage;
  tags?: string[];
}

interface RawDbGallery {
  _id: string;
  title?: string;
  category?: RawCategory;
  description?: string;
  image?: RawImage;
}

function getCategoryLabel(cat: RawCategory): string {
  if (!cat) return "";
  if (typeof cat === "string") return cat;
  if (typeof cat === "object" && typeof cat.name === "string") return cat.name;
  return "";
}

function getImageUrl(img: RawImage): string {
  if (!img) return "";
  if (typeof img === "string") return img.trim();
  if (typeof img === "object" && typeof img.url === "string") {
    return img.url.trim();
  }
  return "";
}

function stripHtml(text = "") {
  return text.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function mapDbBlog(b: RawDbBlog): BlogItem {
  return {
    id: b._id,
    slug: b.slug || b._id,
    title: b.title || "",
    category: getCategoryLabel(b.category),
    description: stripHtml(b.excerpt || b.description || ""),
    image: getImageUrl(b.image) || getImageUrl(b.coverImage),
    tags: Array.isArray(b.tags) ? b.tags : [],
    source: "db",
  };
}

function mapDbGallery(g: RawDbGallery): GalleryResultItem {
  const catLabel = getCategoryLabel(g.category);
  return {
    id: g._id,
    title: g.title || catLabel || "Gallery Image",
    category: catLabel,
    description: stripHtml(g.description || ""),
    image: getImageUrl(g.image),
  };
}

function preloadCatalogOnce() {
  if (cacheFetchPromise) return cacheFetchPromise;
  cacheFetchPromise = Promise.allSettled([
    getProducts({ page: 1, limit: 50, isActive: "true" }),
    getRecentSideWorks({ page: 1, limit: 30, isActive: "true" }),
    getBlogs({ page: 1, limit: 30 }),
    getGallery({ page: 1, limit: 30, isActive: "true" }),
  ]).then(([prodRes, workRes, blogRes, galRes]) => {
    if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value?.data)) {
      cachedProducts = prodRes.value.data;
    }
    if (workRes.status === "fulfilled" && Array.isArray(workRes.value?.data)) {
      cachedSideWorks = workRes.value.data;
    }
    if (blogRes.status === "fulfilled" && Array.isArray(blogRes.value?.data)) {
      cachedDbBlogs = (blogRes.value.data as RawDbBlog[]).map(mapDbBlog);
    }
    if (galRes.status === "fulfilled" && Array.isArray(galRes.value?.data)) {
      cachedDbGallery = (galRes.value.data as RawDbGallery[]).map(mapDbGallery);
    }
  });
  return cacheFetchPromise;
}

const staticArticles: BlogItem[] = articles.map((a) => ({
  id: `art-${a.slug}`,
  slug: a.slug,
  title: a.title,
  category: a.category,
  description: stripHtml(a.seoDescription || a.description),
  image: a.image,
  tags: a.tags,
  source: "article" as const,
}));

const staticGallery: GalleryResultItem[] = GALLERY_ITEMS.map((g) => ({
  id: g.id,
  title: g.title,
  category: g.category,
  description: g.description,
  image: g.image,
}));

interface NavbarSearchProps {
  variant?: SearchVariant;
  onNavigate?: () => void;
}

export default function NavbarSearch({
  variant = "desktop",
  onNavigate,
}: NavbarSearchProps) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  const { categories } = useCategoryStore() as { categories: CategoryItem[] };

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loadingDb, setLoadingDb] = useState(false);
  const [dbProducts, setDbProducts] = useState<ProductItem[]>([]);
  const [dbSideWorks, setDbSideWorks] = useState<SideWorkItem[]>([]);
  const [dbBlogs, setDbBlogs] = useState<BlogItem[]>([]);
  const [dbGallery, setDbGallery] = useState<GalleryResultItem[]>([]);

  const trimmed = query.trim();

  // Instant local fuzzy results (shown immediately even while DB loads)
  const localCategories = useMemo(
    () =>
      fuzzyFilter(
        categories,
        trimmed,
        (c) => ({ title: c.name }),
        5
      ),
    [categories, trimmed]
  );

  const localServices = useMemo(
    () =>
      fuzzyFilter(
        SERVICES,
        trimmed,
        (s) => ({
          title: s.title,
          secondary: [s.h1, s.metaDescription],
          keywords: s.keywords,
        }),
        4
      ),
    [trimmed]
  );

  const localArticles = useMemo(
    () =>
      fuzzyFilter(
        staticArticles,
        trimmed,
        (a) => ({
          title: a.title,
          secondary: [a.category || "", a.description || ""],
          keywords: a.tags,
        }),
        4
      ),
    [trimmed]
  );

  const localGallery = useMemo(
    () =>
      fuzzyFilter(
        staticGallery,
        trimmed,
        (g) => ({
          title: g.title,
          secondary: [g.category || "", g.description || ""],
        }),
        4
      ),
    [trimmed]
  );

  // Close on outside click or Escape
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Debounced live DB fetch + fuzzy fallback for typos
  useEffect(() => {
    if (!trimmed) {
      return;
    }

    const reqId = ++requestIdRef.current;

    const timer = setTimeout(async () => {
      setLoadingDb(true);

      // Start lazy catalog preload for fuzzy typo fallback & gallery search
      const preloadPromise = preloadCatalogOnce();

      const [prodRes, workRes, blogRes] = await Promise.allSettled([
        getProducts({ page: 1, limit: 8, search: trimmed, isActive: "true" }),
        getRecentSideWorks({ page: 1, limit: 6, isActive: "true", search: trimmed }),
        getBlogs({ page: 1, limit: 6, search: trimmed }),
      ]);

      if (reqId !== requestIdRef.current) return;

      // Real DB products (with typo fuzzy fallback if direct regex found nothing)
      let nextProducts: ProductItem[] =
        prodRes.status === "fulfilled" && Array.isArray(prodRes.value?.data)
          ? prodRes.value.data
          : [];

      let nextSideWorks: SideWorkItem[] =
        workRes.status === "fulfilled" && Array.isArray(workRes.value?.data)
          ? workRes.value.data
          : [];

      let nextBlogs: BlogItem[] =
        blogRes.status === "fulfilled" && Array.isArray(blogRes.value?.data)
          ? (blogRes.value.data as RawDbBlog[]).map(mapDbBlog)
          : [];

      // If any direct DB search returned 0 (e.g. mistyped query), run fuzzy fallback on cached catalog
      if (
        nextProducts.length === 0 ||
        nextSideWorks.length === 0 ||
        nextBlogs.length === 0 ||
        cachedDbGallery === null
      ) {
        await preloadPromise;
        if (reqId !== requestIdRef.current) return;

        if (nextProducts.length === 0 && cachedProducts) {
          nextProducts = fuzzyFilter(
            cachedProducts,
            trimmed,
            (p) => ({
              title: p.name,
              secondary: [p.category?.name || "", p.description || ""],
            }),
            6
          );
        }

        if (nextSideWorks.length === 0 && cachedSideWorks) {
          nextSideWorks = fuzzyFilter(
            cachedSideWorks,
            trimmed,
            (w) => ({
              title: w.title,
              secondary: [
                w.shortDescription || "",
                w.location?.district || "",
                w.location?.state || "",
              ],
              keywords: w.servicesUsed,
            }),
            4
          );
        }

        if (nextBlogs.length === 0 && cachedDbBlogs) {
          nextBlogs = fuzzyFilter(
            cachedDbBlogs,
            trimmed,
            (b) => ({
              title: b.title,
              secondary: [b.category || "", b.description || ""],
              keywords: b.tags,
            }),
            4
          );
        }
      }

      const nextGallery = cachedDbGallery
        ? fuzzyFilter(
            cachedDbGallery,
            trimmed,
            (g) => ({
              title: g.title,
              secondary: [g.category || "", g.description || ""],
            }),
            4
          )
        : [];

      setDbProducts(nextProducts.slice(0, 6));
      setDbSideWorks(nextSideWorks.slice(0, 4));
      setDbBlogs(nextBlogs.slice(0, 4));
      setDbGallery(nextGallery.slice(0, 4));
      setLoadingDb(false);
    }, 250);

    return () => clearTimeout(timer);
  }, [trimmed]);

  // Also show cached fuzzy products/sideWorks instantaneously while fresh DB request is in flight
  const displayProducts = useMemo(() => {
    if (!trimmed) return [];
    if (dbProducts.length > 0 && !loadingDb) return dbProducts;
    if (cachedProducts) {
      const instant = fuzzyFilter(
        cachedProducts,
        trimmed,
        (p) => ({
          title: p.name,
          secondary: [p.category?.name || "", p.description || ""],
        }),
        6
      );
      if (instant.length > 0) return instant;
    }
    return dbProducts;
  }, [trimmed, dbProducts, loadingDb]);

  const displaySideWorks = useMemo(() => {
    if (!trimmed) return [];
    if (dbSideWorks.length > 0 && !loadingDb) return dbSideWorks;
    if (cachedSideWorks) {
      const instant = fuzzyFilter(
        cachedSideWorks,
        trimmed,
        (w) => ({
          title: w.title,
          secondary: [
            w.shortDescription || "",
            w.location?.district || "",
            w.location?.state || "",
          ],
          keywords: w.servicesUsed,
        }),
        4
      );
      if (instant.length > 0) return instant;
    }
    return dbSideWorks;
  }, [trimmed, dbSideWorks, loadingDb]);

  // Merge DB blogs + local articles without duplicates
  const mergedBlogs = useMemo(() => {
    const seen = new Set<string>();
    const combined: BlogItem[] = [];
    for (const item of [...dbBlogs, ...localArticles]) {
      const key = item.slug.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    return combined.slice(0, 5);
  }, [dbBlogs, localArticles]);

  // Merge DB gallery + local gallery without duplicates
  const mergedGallery = useMemo(() => {
    const seen = new Set<string>();
    const combined: GalleryResultItem[] = [];
    for (const item of [...dbGallery, ...localGallery]) {
      const key = item.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
    }
    return combined.slice(0, 4);
  }, [dbGallery, localGallery]);

  const hasAnyResult =
    displayProducts.length > 0 ||
    localCategories.length > 0 ||
    localServices.length > 0 ||
    displaySideWorks.length > 0 ||
    mergedBlogs.length > 0 ||
    mergedGallery.length > 0;

  const closeAll = () => {
    setOpen(false);
    onNavigate?.();
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const target = trimmed
      ? `/products?search=${encodeURIComponent(trimmed)}`
      : "/products";
    closeAll();
    router.push(target);
  };

  const handleChange = (value: string) => {
    setQuery(value);
    if (value.trim()) {
      setOpen(true);
      setLoadingDb(true);
    } else {
      setOpen(false);
      setLoadingDb(false);
      setDbProducts([]);
      setDbSideWorks([]);
      setDbBlogs([]);
      setDbGallery([]);
    }
  };

  const handleClear = () => {
    setQuery("");
    setOpen(false);
    setLoadingDb(false);
    setDbProducts([]);
    setDbSideWorks([]);
    setDbBlogs([]);
    setDbGallery([]);
  };

  // Variant-specific input & button styles matching existing navbar
  const inputClass =
    variant === "compact"
      ? "w-full px-3 py-1.5 text-sm text-gray-700 outline-none bg-white min-w-0"
      : variant === "mobile"
        ? "flex-1 px-2.5 py-2 text-sm text-gray-700 outline-none bg-white min-w-0"
        : variant === "drawer"
          ? "flex-1 px-3 py-2 text-sm text-gray-700 outline-none bg-white min-w-0"
          : "flex-1 px-4 py-2 text-sm text-gray-700 outline-none bg-white min-w-0";

  const buttonClass =
    variant === "compact"
      ? "bg-brand text-white px-3 py-2 transition shrink-0 cursor-pointer hover:opacity-90"
      : variant === "mobile" || variant === "drawer"
        ? "bg-brand text-white px-3.5 py-2.5 transition shrink-0 cursor-pointer hover:opacity-90"
        : "bg-brand text-white px-5 py-2 text-sm font-medium transition shrink-0 cursor-pointer hover:opacity-90";

  const placeholder =
    variant === "compact" ? "Search..." : "Search products, services, blogs...";

  const dropdownWidthClass =
    variant === "compact"
      ? "right-0 w-[360px] max-w-[90vw]"
      : variant === "mobile"
        ? "left-0 right-0 min-w-[290px]"
        : "left-0 right-0";

  return (
    <div ref={wrapperRef} className={`relative ${variant === "compact" ? "w-full" : "flex-1 min-w-0"}`}>
      <form
        onSubmit={handleSubmit}
        className="flex items-center border-2 border-brand rounded-md overflow-hidden bg-white w-full"
      >
        <input
          type="text"
          value={query}
          onFocus={() => {
            if (trimmed) setOpen(true);
            void preloadCatalogOnce();
          }}
          onChange={(e) => handleChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Search website"
          className={inputClass}
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            className="p-1.5 text-gray-400 hover:text-gray-700 transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        <button type="submit" aria-label="Search" className={buttonClass}>
          {variant === "desktop" ? (
            "Search"
          ) : (
            <Search className="h-4 w-4" />
          )}
        </button>
      </form>

      {/* Live Dropdown Results */}
      {open && trimmed && (
        <div
          className={`absolute top-full mt-1.5 ${dropdownWidthClass} bg-white border border-slate-200 rounded-xl shadow-2xl z-[9999] max-h-[70vh] overflow-y-auto`}
        >
          {/* Loading bar when DB data is still fetching */}
          {loadingDb && (
            <div className="flex items-center gap-2 px-3.5 py-2 text-[11px] font-medium text-slate-500 bg-slate-50 border-b border-slate-100 sticky top-0 z-10">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" />
              <span>Searching live database...</span>
            </div>
          )}

          {!hasAnyResult && !loadingDb ? (
            <div className="px-4 py-8 text-center">
              <p className="text-sm font-semibold text-slate-700">
                &ldquo;{trimmed}&rdquo; ke liye koi result nahi mila
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Try &ldquo;Gate&rdquo;, &ldquo;Grill&rdquo;, &ldquo;Railing&rdquo;, &ldquo;Tin Shed&rdquo;, or &ldquo;Welding&rdquo;
              </p>
              <Link
                href={`/products?search=${encodeURIComponent(trimmed)}`}
                onClick={closeAll}
                className="inline-flex items-center gap-1 mt-3 text-xs font-bold text-brand hover:underline"
              >
                Browse all products
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {/* Categories */}
              {localCategories.length > 0 && (
                <div className="p-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                    <Tag className="w-3 h-3 text-brand" />
                    Categories
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {localCategories.map((cat) => (
                      <Link
                        key={cat._id}
                        href={`/products?category=${cat._id}`}
                        onClick={closeAll}
                        className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-brand hover:text-white transition"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Products (Live DB + typo fallback) */}
              {displayProducts.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center gap-1.5">
                    <Package className="w-3 h-3 text-brand" />
                    Products
                  </p>
                  <div className="space-y-0.5">
                    {displayProducts.map((p) => {
                      const price =
                        p.finalPrice ??
                        (typeof p.price === "number"
                          ? p.price - (p.price * (p.discount || 0)) / 100
                          : null);
                      return (
                        <Link
                          key={p._id}
                          href={`/product/${p.slug || p._id}`}
                          onClick={closeAll}
                          className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 transition group"
                        >
                          <div className="relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                            {getImageUrl(p.mainImage) ? (
                              <Image
                                src={getImageUrl(p.mainImage)}
                                alt={p.name}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300">
                                <Package className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-800 group-hover:text-brand truncate">
                              {p.name}
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {getCategoryLabel(p.category) || "Product"}
                            </p>
                          </div>
                          {typeof price === "number" && (
                            <span className="text-xs font-extrabold text-brand shrink-0">
                              ₹{price.toLocaleString("en-IN")}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Services (Instant local) */}
              {localServices.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center gap-1.5">
                    <Wrench className="w-3 h-3 text-brand" />
                    Services
                  </p>
                  <div className="space-y-0.5">
                    {localServices.map((s) => (
                      <Link
                        key={s.slug}
                        href={`/services/${s.slug}`}
                        onClick={closeAll}
                        className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-slate-50 transition group"
                      >
                        <div className="w-7 h-7 rounded-md bg-brandBG-icon flex items-center justify-center shrink-0">
                          <Wrench className="w-3.5 h-3.5 text-brand" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 group-hover:text-brand truncate">
                            {s.title}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {s.metaDescription}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent Side Works (Live DB + typo fallback) */}
              {displaySideWorks.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center gap-1.5">
                    <Hammer className="w-3 h-3 text-brand" />
                    Recent Works
                  </p>
                  <div className="space-y-0.5">
                    {displaySideWorks.map((w) => (
                      <Link
                        key={w._id}
                        href={`/side-works/${w.slug}`}
                        onClick={closeAll}
                        className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 transition group"
                      >
                        <div className="relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                          {getImageUrl(w.coverImage) ? (
                            <Image
                              src={getImageUrl(w.coverImage)}
                              alt={w.title}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <Hammer className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 group-hover:text-brand truncate">
                            {w.title}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {[w.location?.district, w.location?.state]
                              .filter(Boolean)
                              .join(", ") || "Recent Work"}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Blogs & Articles (Local instant + Live DB merged) */}
              {mergedBlogs.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center gap-1.5">
                    <FileText className="w-3 h-3 text-brand" />
                    Blogs &amp; Articles
                  </p>
                  <div className="space-y-0.5">
                    {mergedBlogs.map((b) => (
                      <Link
                        key={`${b.source}-${b.id}`}
                        href={`/blog/${b.slug}`}
                        onClick={closeAll}
                        className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 transition group"
                      >
                        <div className="relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                          {getImageUrl(b.image) ? (
                            <Image
                              src={getImageUrl(b.image)}
                              alt={b.title}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <FileText className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 group-hover:text-brand truncate">
                            {b.title}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {getCategoryLabel(b.category) || (b.source === "article" ? "Article" : "Blog")}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Gallery (Local instant + Live DB merged) */}
              {mergedGallery.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1 flex items-center gap-1.5">
                    <ImageIcon className="w-3 h-3 text-brand" />
                    Gallery
                  </p>
                  <div className="space-y-0.5">
                    {mergedGallery.map((g) => (
                      <Link
                        key={g.id}
                        href="/gallery"
                        onClick={closeAll}
                        className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 transition group"
                      >
                        <div className="relative w-10 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                          {getImageUrl(g.image) ? (
                            <Image
                              src={getImageUrl(g.image)}
                              alt={g.title}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <ImageIcon className="w-4 h-4" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 group-hover:text-brand truncate">
                            {g.title}
                          </p>
                          <p className="text-[10px] text-slate-400 truncate">
                            {getCategoryLabel(g.category) || "Gallery"}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer CTA */}
              <Link
                href={`/products?search=${encodeURIComponent(trimmed)}`}
                onClick={closeAll}
                className="flex items-center justify-between px-4 py-2.5 bg-slate-50 hover:bg-brand/10 text-xs font-bold text-brand transition"
              >
                <span className="truncate">
                  View all results for &ldquo;{trimmed}&rdquo;
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
