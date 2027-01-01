"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, Tag } from "lucide-react";
import { SkeletonImage } from "@/components/common/SkeletonMedia";
import { getProducts } from "@/apis/products";
import { createOrder } from "@/apis/orderApi";
import useCategoryStore from "@/store/useCategoryStore";
import useUserStore from "@/store/useUserStore";
import useWishlistStore from "@/store/useWishlistStore";
import useOrderStore from "@/store/useOrderStore";
import LoginModal from "@/components/common/LoginModal";
import type { ServerCategory, ServerProduct } from "@/lib/serverApi";

type StoredUser = {
  name?: string;
  email?: string;
  mobile?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
} | null;

interface HomeProductsProps {
  initialProducts: ServerProduct[];
  initialCategories: ServerCategory[];
}

function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200/70 rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-slate-200" />
      <div className="p-3 sm:p-4 flex flex-col gap-2.5">
        <div className="h-2.5 w-16 bg-slate-200 rounded-full" />
        <div className="h-4 w-5/6 bg-slate-200 rounded-full" />
        <div className="h-4 w-1/3 bg-slate-200 rounded-full" />
        <div className="flex gap-2 mt-1">
          <div className="flex-1 h-8 bg-slate-200 rounded-lg" />
          <div className="w-9 h-8 bg-slate-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function HomeProducts({
  initialProducts,
  initialCategories,
}: HomeProductsProps) {
  const { categories: storeCategories } = useCategoryStore() as {
    categories: ServerCategory[];
  };
  const categories =
    storeCategories.length > 0 ? storeCategories : initialCategories;

  const { isLoggedIn, token, user } = useUserStore() as {
    isLoggedIn: boolean;
    token: string | null;
    user: StoredUser;
  };
  const { wishlistIds, addWishlist: storeAddWishlist } = useWishlistStore() as {
    wishlistIds: string[];
    addWishlist: (productId: string, token: string | null) => Promise<void>;
  };
  const { orderedProductIds, markOrdered, fetchMyOrders } = useOrderStore() as {
    orderedProductIds: string[];
    markOrdered: (productId: string) => void;
    fetchMyOrders: (token: string | null) => Promise<void>;
  };

  const [activeCategory, setActiveCategory] = useState("All");
  const [products, setProducts] = useState<ServerProduct[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [orderingId, setOrderingId] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);
  const [pendingOrderProduct, setPendingOrderProduct] =
    useState<ServerProduct | null>(null);

  const reqIdRef = useRef(0);

  const handleCategoryChange = async (catId: string) => {
    if (catId === activeCategory) return;
    setActiveCategory(catId);

    if (catId === "All" && initialProducts.length > 0) {
      reqIdRef.current += 1;
      setProducts(initialProducts);
      setLoading(false);
      return;
    }

    const reqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const res = await getProducts({
        page: 1,
        limit: 8,
        category: catId === "All" ? "" : catId,
        isActive: "true",
      });
      if (reqId !== reqIdRef.current) return;
      setProducts(Array.isArray(res?.data) ? res.data : []);
    } catch {
      if (reqId !== reqIdRef.current) return;
      setProducts([]);
    } finally {
      if (reqId === reqIdRef.current) setLoading(false);
    }
  };

  const placeOrder = async (
    product: ServerProduct,
    activeUser: StoredUser,
    activeToken: string
  ) => {
    const finalPrice =
      product.finalPrice ??
      product.price - (product.price * (product.discount || 0)) / 100;
    try {
      setOrderError(null);
      setOrderingId(product._id);
      await createOrder(
        {
          productId: product._id,
          productPrice: finalPrice,
          orderFor: product.name,
          name:
            activeUser?.name?.trim() ||
            (activeUser?.mobile ? `Customer ${activeUser.mobile}` : "Customer"),
          email: activeUser?.email || "",
          mobile: activeUser?.mobile || "",
          address: activeUser?.address || "",
          city: activeUser?.city || "",
          state: activeUser?.state || "",
          pincode: activeUser?.pincode || "",
          message: `Ordered from website: ${product.name} (₹${finalPrice.toLocaleString("en-IN")})`,
        },
        activeToken
      );
      markOrdered(product._id);
      void fetchMyOrders(activeToken);
    } catch {
      setOrderError("Order place nahi ho paya. Please dobara try karein.");
    } finally {
      setOrderingId(null);
    }
  };

  const handleOrderClick = async (product: ServerProduct) => {
    if (orderedProductIds.includes(product._id) || orderingId === product._id) {
      return;
    }
    if (!isLoggedIn || !token) {
      setPendingProductId(null);
      setPendingOrderProduct(product);
      setLoginModalOpen(true);
      return;
    }
    await placeOrder(product, user, token);
  };

  const handleWishlistClick = async (productId: string) => {
    if (!isLoggedIn || !token) {
      setPendingOrderProduct(null);
      setPendingProductId(productId);
      setLoginModalOpen(true);
      return;
    }
    await storeAddWishlist(productId, token);
  };

  const viewAllHref =
    activeCategory !== "All"
      ? `/products?category=${activeCategory}`
      : "/products";

  return (
    <>
      <section
        aria-labelledby="home-products-heading"
        className="bg-slate-50 border-b border-slate-200/80 py-8 sm:py-12 px-4 sm:px-6 md:px-10 font-sans"
      >
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <div className="w-10 h-[3px] bg-brand rounded-full mb-2.5" />
              <h2
                id="home-products-heading"
                className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight"
              >
                Our Popular <span className="text-brand">Products</span>
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Custom iron &amp; steel gates, grills, railings, sheds &amp; heavy-duty fabrication.
              </p>
            </div>
            <Link
              href={viewAllHref}
              className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline shrink-0"
            >
              View All Products
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Category Tabs */}
          {categories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 mb-6">
              <button
                type="button"
                onClick={() => handleCategoryChange("All")}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  activeCategory === "All"
                    ? "bg-brand text-white border-brand shadow-sm shadow-brand/20"
                    : "bg-white text-slate-600 border-slate-200 hover:border-brand hover:text-brand"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => handleCategoryChange(cat._id)}
                  className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                    activeCategory === cat._id
                      ? "bg-brand text-white border-brand shadow-sm shadow-brand/20"
                      : "bg-white text-slate-600 border-slate-200 hover:border-brand hover:text-brand"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {orderError && (
            <div className="mb-4 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-lg">
              {orderError}
            </div>
          )}

          {/* Products Grid — 2 cols mobile, 3 cols md, 4 cols lg */}
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12 bg-white border border-slate-200/70 rounded-xl text-sm text-slate-400">
              Is category me abhi koi product available nahi hai.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {products.map((product) => {
                const productHref = `/product/${product.slug || product._id}`;
                const finalPrice =
                  product.finalPrice ??
                  product.price -
                    (product.price * (product.discount || 0)) / 100;
                const isOrdered = orderedProductIds.includes(product._id);
                const isOrdering = orderingId === product._id;
                const isWishlisted = wishlistIds.includes(product._id);

                return (
                  <article
                    key={product._id}
                    className="bg-white border border-slate-200/70 rounded-xl overflow-hidden hover:border-brand/30 hover:shadow-xl hover:shadow-brand/5 hover:-translate-y-1 transition-all duration-300 group flex flex-col"
                  >
                    {/* Crawlable product link wrapping image + info */}
                    <Link href={productHref} className="flex flex-col flex-1">
                      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden shrink-0">
                        {product.mainImage?.url && (
                          <SkeletonImage
                            src={product.mainImage.url}
                            alt={product.name}
                            fill
                            sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                            unoptimized
                          />
                        )}
                        {product.category?.name && (
                          <span className="absolute top-2 left-2 px-2 py-0.5 bg-brand text-white text-[9px] sm:text-[10px] font-bold rounded-full truncate max-w-[65%]">
                            {product.category.name}
                          </span>
                        )}
                        {product.discount > 0 && (
                          <span className="absolute top-2 right-2 px-1.5 sm:px-2 py-0.5 bg-red-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full flex items-center gap-0.5">
                            <Tag className="w-2.5 h-2.5" />
                            {product.discount}%
                          </span>
                        )}
                      </div>

                      <div className="p-3 sm:p-4 pb-2 flex flex-col gap-1.5 flex-1">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-brand transition-colors leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                        <div className="flex items-baseline gap-1.5 mt-auto pt-1 flex-wrap">
                          <span className="text-sm sm:text-base font-extrabold text-brand">
                            ₹{finalPrice.toLocaleString("en-IN")}
                          </span>
                          {product.discount > 0 && (
                            <span className="text-[10px] sm:text-xs text-slate-400 line-through">
                              ₹{product.price.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>

                    {/* Actions kept outside <Link> for valid HTML & clean hydration */}
                    <div className="px-3 sm:px-4 pb-3 sm:pb-4 pt-1 flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => handleOrderClick(product)}
                        disabled={isOrdering || isOrdered}
                        className={`flex-1 py-2 text-[11px] sm:text-xs font-bold rounded-lg transition-all duration-200 flex items-center justify-center gap-1 cursor-pointer disabled:cursor-default ${
                          isOrdered
                            ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                            : "bg-brand text-white hover:opacity-90 disabled:opacity-70"
                        }`}
                      >
                        {isOrdering ? (
                          "Ordering..."
                        ) : isOrdered ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Ordered
                          </>
                        ) : (
                          "Order Now"
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleWishlistClick(product._id)}
                        aria-label={
                          isWishlisted
                            ? "Remove from Wishlist"
                            : "Add to Wishlist"
                        }
                        className={`p-2 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shrink-0 cursor-pointer ${
                          isWishlisted
                            ? "bg-red-500 border-transparent text-white"
                            : "bg-white border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-300"
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${isWishlisted ? "fill-current" : ""}`}
                        />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* View All Products CTA */}
          <div className="text-center mt-8">
            <Link
              href={viewAllHref}
              className="inline-flex items-center gap-2 px-7 py-3 bg-brand text-white font-bold text-sm rounded-full shadow-md shadow-brand/25 hover:opacity-90 hover:scale-[1.02] active:scale-95 transition-all"
            >
              View All Products
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <LoginModal
        isOpen={loginModalOpen}
        onClose={() => {
          setLoginModalOpen(false);
          setPendingProductId(null);
          setPendingOrderProduct(null);
        }}
        pendingProductId={pendingProductId}
        subtitle={
          pendingOrderProduct
            ? `Login to order ${pendingOrderProduct.name}`
            : undefined
        }
        onLoginSuccess={
          pendingOrderProduct
            ? async (loggedInUser, loggedInToken) => {
                await placeOrder(
                  pendingOrderProduct,
                  loggedInUser as StoredUser,
                  loggedInToken
                );
              }
            : undefined
        }
      />
    </>
  );
}
