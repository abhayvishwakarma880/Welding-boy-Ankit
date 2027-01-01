"use client";

import { useState } from "react";
import Link from "next/link";
import { Tag, Search, ImageIcon, Heart, Check } from "lucide-react";
import { SkeletonImage } from "@/components/common/SkeletonMedia";
import { Product } from "./ProductsClient";
import type { ServerCategory } from "@/lib/serverApi";
import { createOrder } from "@/apis/orderApi";
import useUserStore from "@/store/useUserStore";
import useWishlistStore from "@/store/useWishlistStore";
import useOrderStore from "@/store/useOrderStore";
import LoginModal from "@/components/common/LoginModal";

type StoredUser = {
  name?: string;
  email?: string;
  mobile?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
} | null;

type Props = {
  products: Product[];
  totalProducts: number;
  loading: boolean;
  page: number;
  totalPages: number;
  categories: ServerCategory[];
  activeCategory: string;
  onCategoryChange: (catId: string) => void;
  search: string;
  onSearch: (q: string) => void;
  onLoadMore: () => void;
};

function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200/70 rounded-xl overflow-hidden animate-pulse">
      <div className="h-48 bg-slate-200" />
      <div className="p-4 flex flex-col gap-3">
        <div className="h-2.5 w-16 bg-slate-200 rounded-full" />
        <div className="h-4 w-full bg-slate-200 rounded-full" />
        <div className="h-3 w-3/4 bg-slate-200 rounded-full" />
        <div className="h-3 w-1/2 bg-slate-200 rounded-full" />
        <div className="flex gap-2 mt-1">
          <div className="flex-1 h-8 bg-slate-200 rounded-lg" />
          <div className="flex-1 h-8 bg-slate-200 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export default function ProductsGrid({
  products,
  totalProducts,
  loading,
  page,
  totalPages,
  categories,
  activeCategory,
  onCategoryChange,
  search,
  onSearch,
  onLoadMore,
}: Props) {
  const [inputValue, setInputValue] = useState(search);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);
  const [pendingOrderProduct, setPendingOrderProduct] = useState<Product | null>(null);
  const [orderingId, setOrderingId] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  const { isLoggedIn, token, user } = useUserStore() as {
    isLoggedIn: boolean;
    token: string | null;
    user: StoredUser;
  };
  const { wishlistIds, addWishlist: storeAddWishlist } = useWishlistStore();
  const { orderedProductIds, markOrdered, fetchMyOrders } = useOrderStore() as {
    orderedProductIds: string[];
    markOrdered: (productId: string) => void;
    fetchMyOrders: (token: string | null) => Promise<void>;
  };

  const placeOrder = async (
    product: Product,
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

  const handleOrderClick = async (product: Product, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (orderedProductIds.includes(product._id) || orderingId === product._id) return;
    if (!isLoggedIn || !token) {
      setPendingProductId(null);
      setPendingOrderProduct(product);
      setLoginModalOpen(true);
      return;
    }
    await placeOrder(product, user, token);
  };

  const handleWishlistClick = async (
    productId: string,
    e: React.MouseEvent,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isLoggedIn) {
      setPendingOrderProduct(null);
      setPendingProductId(productId);
      setLoginModalOpen(true);
      return;
    }
    await storeAddWishlist(productId, token);
  };

  const categoryList = [
    { _id: "All", name: "All" },
    ...categories,
  ];

  return (
    <>
      <section className="bg-slate-50 py-14 px-6 md:px-12 font-sans">
        <div className="max-w-7xl mx-auto">
          {/* Heading */}
          <div className="text-center mb-8">
            <div className="w-12 h-[3px] bg-brand rounded-full mx-auto mb-4" />
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              All <span className="text-brand">Products</span>
            </h1>
            {!loading && (
              <p className="mt-2 text-sm text-slate-500">
                {totalProducts} {totalProducts === 1 ? "product" : "products"} — filter by category
              </p>
            )}
          </div>

          {/* Search */}
          <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white mb-6 max-w-md mx-auto">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && onSearch(inputValue.trim())
              }
              placeholder="Search products..."
              className="flex-1 px-4 py-2.5 text-sm text-slate-700 outline-none bg-transparent"
            />
            <button
              onClick={() => onSearch(inputValue.trim())}
              aria-label="Search products"
              className="px-4 py-2.5 bg-brand text-white hover:bg-brand-hover transition cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile / Tablet Category Chips */}
          <div className="flex lg:hidden gap-2 overflow-x-auto scrollbar-hide pb-2 mb-6">
            {categoryList.map((cat) => (
              <button
                key={cat._id}
                onClick={() => onCategoryChange(cat._id)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-200 cursor-pointer ${
                  activeCategory === cat._id
                    ? "bg-brand text-white border-brand"
                    : "bg-white text-slate-600 border-slate-200 hover:border-brand hover:text-brand"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Desktop 4-col layout: 1-col sticky categories + 3-col products */}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
            {/* Left Sticky Category Sidebar (takes exact width of 1 product card) */}
            <aside className="hidden lg:block lg:col-span-1 lg:sticky lg:top-32 bg-white border border-slate-200/80 rounded-xl p-4 shadow-sm max-h-[calc(100vh-9rem)] overflow-y-auto">
              <h3 className="text-xs font-extrabold text-slate-500 uppercase tracking-widest mb-3 px-2 flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-brand inline-block" />
                Categories
              </h3>
              <nav aria-label="Product categories" className="flex flex-col gap-1">
                {categoryList.map((cat) => {
                  const isActive = activeCategory === cat._id;
                  return (
                    <button
                      key={cat._id}
                      onClick={() => onCategoryChange(cat._id)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 cursor-pointer flex items-center gap-2.5 ${
                        isActive
                          ? "bg-brand text-white font-semibold shadow-sm shadow-brand/20"
                          : "text-slate-600 hover:bg-brand/10 hover:text-brand"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          isActive ? "bg-white" : "bg-brand"
                        }`}
                      />
                      <span className="truncate">{cat.name}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>

            {/* Right Products Area (3 products per row on desktop) */}
            <div className="lg:col-span-3">
              {orderError && (
                <div className="mb-4 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-lg">
                  {orderError}
                </div>
              )}
              {/* Grid */}
              {loading && page === 1 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <SkeletonCard key={i} />
                  ))}
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-16 text-slate-400 text-sm bg-white border border-slate-200/70 rounded-xl">
                  Koi product nahi mila.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {products.map((product) => (
                <Link
                  key={product._id}
                  href={`/product/${product.slug || product._id}`}
                  className="bg-white border border-slate-200/70 rounded-xl overflow-hidden hover:border-brand/30 hover:shadow-xl hover:shadow-brand/5 hover:-translate-y-1 transition-all duration-300 group flex flex-col"
                >
                  {/* Main Image */}
                  <div className="relative h-48 bg-slate-100 overflow-hidden shrink-0">
                    {product.mainImage?.url && (
                      <SkeletonImage
                        src={product.mainImage.url}
                        alt={product.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        unoptimized
                      />
                    )}
                    {/* Category badge */}
                    <span className="absolute top-3 left-3 px-2.5 py-1 bg-brand text-white text-[10px] font-bold rounded-full">
                      {product.category?.name}
                    </span>
                    {/* Discount badge */}
                    {product.discount > 0 && (
                      <span className="absolute top-3 right-3 px-2 py-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" />
                        {product.discount}% OFF
                      </span>
                    )}
                    {/* Gallery count */}
                    {product.galleryImages?.length > 0 && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/50 text-white text-[9px] font-semibold rounded-full flex items-center gap-1">
                        <ImageIcon className="w-2.5 h-2.5" />+
                        {product.galleryImages.length}
                      </span>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-4 flex flex-col gap-2.5 flex-1">
                    <div className="flex-1">
                      <h3 className="text-sm font-bold text-slate-800 group-hover:text-brand transition-colors duration-200 leading-snug">
                        {product.name}
                      </h3>
                      {product.description && (
                        <p className="mt-1.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                          {product.description}
                        </p>
                      )}
                    </div>

                    {/* Price row */}
                    <div className="flex items-center gap-2">
                      <span className="text-base font-extrabold text-brand">
                        ₹{product.finalPrice?.toLocaleString("en-IN")}
                      </span>
                      {product.discount > 0 && (
                        <>
                          <span className="text-xs text-slate-400 line-through">
                            ₹{product.price?.toLocaleString("en-IN")}
                          </span>
                          <span className="text-[10px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">
                            Save ₹
                            {(
                              product.price - product.finalPrice
                            )?.toLocaleString("en-IN")}
                          </span>
                        </>
                      )}
                    </div>

                    {/* aboutThisProduct snippet */}
                    {product.aboutThisProduct && (
                      <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-1 italic">
                        {product.aboutThisProduct
                          .replace(/<[^>]*>/g, "")
                          .slice(0, 80)}
                      </p>
                    )}

                    <div className="flex items-center gap-1.5 text-[10px] font-semibold text-brand">
                      <span className="w-3 h-3 rounded-full border border-brand flex items-center justify-center text-[8px]">
                        ✓
                      </span>
                      Custom Size Available
                    </div>

                    {/* Actions */}
                    <div
                      className="flex gap-2 mt-auto"
                      onClick={(e) => e.preventDefault()}
                    >
                      <span className="flex-1 py-2 text-xs font-bold rounded-lg border border-brand text-brand group-hover:bg-brand group-hover:!text-white transition-all duration-200 text-center">
                        View Details
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleOrderClick(product, e)}
                        disabled={
                          orderingId === product._id ||
                          orderedProductIds.includes(product._id)
                        }
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-200 text-center flex items-center justify-center gap-1 cursor-pointer disabled:cursor-default ${
                          orderedProductIds.includes(product._id)
                            ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                            : "bg-brand text-white hover:opacity-90 disabled:opacity-70"
                        }`}
                      >
                        {orderingId === product._id ? (
                          "Ordering..."
                        ) : orderedProductIds.includes(product._id) ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Ordered
                          </>
                        ) : (
                          "Order Now"
                        )}
                      </button>
                      <button
                        onClick={(e) => handleWishlistClick(product._id, e)}
                        className={`p-2 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 shrink-0 ${
                          wishlistIds.includes(product._id)
                            ? "bg-red-500 border-transparent text-white"
                            : "bg-white border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-300"
                        }`}
                        title={
                          wishlistIds.includes(product._id)
                            ? "Remove from Wishlist"
                            : "Add to Wishlist"
                        }
                      >
                        <Heart
                          className={`w-3.5 h-3.5 transition-all duration-200 ${
                            wishlistIds.includes(product._id)
                              ? "fill-current"
                              : ""
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

              {/* Load More Skeletons */}
              {loading && page > 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-5">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <SkeletonCard key={`more-${i}`} />
                  ))}
                </div>
              )}

              {/* Load More */}
              {!loading && page < totalPages && (
                <div className="text-center mt-8">
                  <button
                    onClick={onLoadMore}
                    className="px-6 py-2.5 rounded-full border border-brand text-brand text-sm font-semibold hover:bg-brand hover:!text-white transition-all duration-300 cursor-pointer"
                  >
                    Load More
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Login Modal */}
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
