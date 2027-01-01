"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Package,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import useUserStore from "@/store/useUserStore";
import useOrderStore from "@/store/useOrderStore";

interface OrderProduct {
  _id: string;
  name: string;
  slug?: string;
  price?: number;
  discount?: number;
  finalPrice?: number;
  mainImage?: { url: string };
}

interface OrderItem {
  _id: string;
  orderFor: string;
  productId?: OrderProduct | null;
  productPrice?: number | null;
  name?: string;
  mobile?: string;
  message?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  createdAt: string;
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function MyOrdersPage() {
  const router = useRouter();
  const { isLoggedIn, isInitialized, token } = useUserStore() as {
    isLoggedIn: boolean;
    isInitialized: boolean;
    token: string | null;
  };
  const { orders, loading, fetchMyOrders, removeOrder } = useOrderStore() as {
    orders: OrderItem[];
    loading: boolean;
    fetchMyOrders: (token: string | null) => Promise<void>;
    removeOrder: (orderId: string, token: string) => Promise<{ success: boolean }>;
  };

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isInitialized) return;
    if (!isLoggedIn || !token) {
      router.push("/login");
      return;
    }
    fetchMyOrders(token);
  }, [isInitialized, isLoggedIn, token, router, fetchMyOrders]);

  const handleDelete = async (orderId: string) => {
    if (!token || deletingId) return;
    try {
      setError(null);
      setDeletingId(orderId);
      await removeOrder(orderId, token);
    } catch {
      setError("Order delete nahi ho paya. Please dobara try karein.");
    } finally {
      setDeletingId(null);
    }
  };

  if (!isInitialized || !isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <button
            onClick={() => router.back()}
            aria-label="Go back"
            className="p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-brand hover:border-brand transition cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-6 h-6 text-brand" />
              My Orders
            </h1>
            {!loading && (
              <p className="text-sm text-slate-500 mt-0.5">
                {orders.length} {orders.length === 1 ? "order" : "orders"}
              </p>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-5 px-4 py-3 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl">
            {error}
          </div>
        )}

        {/* Loading Skeleton */}
        {loading && orders.length === 0 ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-slate-200 p-4 flex gap-4 animate-pulse"
              >
                <div className="w-24 h-24 rounded-lg bg-slate-200 shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-3 w-28 bg-slate-200 rounded-full" />
                  <div className="h-4 w-2/3 bg-slate-200 rounded-full" />
                  <div className="h-4 w-24 bg-slate-200 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : orders.length === 0 ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-24 h-24 bg-brandBG-icon rounded-full flex items-center justify-center mb-6">
              <Package className="w-12 h-12 text-brand" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">
              Abhi koi order nahi hai
            </h2>
            <p className="text-sm text-slate-500 mb-6 max-w-xs">
              Products explore karein aur apna pasandida design order karein.
            </p>
            <Link
              href="/products"
              className="flex items-center gap-2 px-6 py-2.5 bg-brand text-white rounded-lg font-semibold text-sm hover:opacity-90 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              Browse Products
            </Link>
          </div>
        ) : (
          /* Orders List */
          <div className="space-y-4">
            {orders.map((order) => {
              const product = order.productId;
              const title = product?.name || order.orderFor;
              const price =
                typeof order.productPrice === "number"
                  ? order.productPrice
                  : product?.finalPrice;
              const productHref = product
                ? `/product/${product.slug || product._id}`
                : null;
              const location = [
                order.address,
                order.city,
                order.state,
                order.pincode,
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <div
                  key={order._id}
                  className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 hover:border-brand/30 hover:shadow-md transition-all"
                >
                  {/* Thumbnail */}
                  <div className="relative w-full sm:w-28 h-44 sm:h-28 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                    {product?.mainImage?.url ? (
                      <Image
                        src={product.mainImage.url}
                        alt={title}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <Package className="w-10 h-10" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        Order #{order._id.slice(-6).toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        {fmtDate(order.createdAt)}
                      </span>
                    </div>

                    {productHref ? (
                      <Link
                        href={productHref}
                        className="text-base font-bold text-slate-900 hover:text-brand transition line-clamp-1"
                      >
                        {title}
                      </Link>
                    ) : (
                      <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                        {title}
                      </h3>
                    )}

                    {typeof price === "number" && (
                      <p className="text-base font-extrabold text-brand">
                        ₹{price.toLocaleString("en-IN")}
                      </p>
                    )}

                    {location && (
                      <p className="text-xs text-slate-500 flex items-start gap-1.5 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                        <span className="line-clamp-1">{location}</span>
                      </p>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2 mt-2 sm:mt-auto pt-1 flex-wrap">
                      {productHref && (
                        <Link
                          href={productHref}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-brand text-brand hover:bg-brand hover:!text-white transition"
                        >
                          View Product
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(order._id)}
                        disabled={deletingId === order._id}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-red-200 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {deletingId === order._id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
