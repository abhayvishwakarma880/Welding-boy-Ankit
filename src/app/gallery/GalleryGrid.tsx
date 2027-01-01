"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { SkeletonImage } from "@/components/common/SkeletonMedia";
import { getGallery } from "@/apis/gallery";
import type { ServerGalleryItem } from "@/lib/serverApi";

interface GalleryGridProps {
  initialItems: ServerGalleryItem[];
  initialTotalPages: number;
  hasInitialData: boolean;
}

export default function GalleryGrid({
  initialItems,
  initialTotalPages,
  hasInitialData,
}: GalleryGridProps) {
  const [items, setItems] = useState<ServerGalleryItem[]>(initialItems);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(!hasInitialData);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Fallback client fetch if backend was momentarily unavailable during SSR
  useEffect(() => {
    if (hasInitialData) return;
    let cancelled = false;

    getGallery({ page: 1, limit: 24, isActive: "true" })
      .then((res) => {
        if (cancelled) return;
        const data = (Array.isArray(res?.data) ? res.data : []).filter(
          (item: ServerGalleryItem) => Boolean(item?.image?.url)
        );
        setItems(data);
        setTotalPages(res?.pagination?.totalPages || 1);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hasInitialData]);

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    try {
      setLoadingMore(true);
      const res = await getGallery({ page: nextPage, limit: 24, isActive: "true" });
      const data = (Array.isArray(res?.data) ? res.data : []).filter(
        (item: ServerGalleryItem) => Boolean(item?.image?.url)
      );
      setItems((prev) => [...prev, ...data]);
      setPage(nextPage);
      setTotalPages(res?.pagination?.totalPages || totalPages);
    } finally {
      setLoadingMore(false);
    }
  };

  const prev = useCallback(() => {
    setLightboxIndex((p) =>
      p !== null && items.length > 0 ? (p - 1 + items.length) % items.length : null
    );
  }, [items.length]);

  const next = useCallback(() => {
    setLightboxIndex((p) =>
      p !== null && items.length > 0 ? (p + 1) % items.length : null
    );
  }, [items.length]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "Escape") setLightboxIndex(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex, next, prev]);

  useEffect(() => {
    document.body.style.overflow = lightboxIndex !== null ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [lightboxIndex]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) next();
      else prev();
    }
    touchStartX.current = null;
  };

  return (
    <section className="py-6 sm:py-8 px-4 sm:px-6 md:px-10 font-sans">
      <div className="max-w-7xl mx-auto">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="aspect-square bg-slate-200 rounded-xl animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20 text-slate-400 text-sm">
            Abhi gallery me koi image nahi hai.
          </div>
        ) : (
          <>
            {/* Pure image-only grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {items.map((item, index) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`View gallery image ${index + 1}`}
                  className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-200 shadow-sm cursor-pointer group focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <SkeletonImage
                    src={item.image.url}
                    alt={`Vishwakarma Welding work ${index + 1}`}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-300 flex items-center justify-center">
                    <ZoomIn className="w-7 h-7 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>
                </button>
              ))}
            </div>

            {loadingMore && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 mt-3 sm:mt-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={`more-${i}`}
                    className="aspect-square bg-slate-200 rounded-xl animate-pulse"
                  />
                ))}
              </div>
            )}

            {page < totalPages && (
              <div className="text-center mt-8">
                <button
                  type="button"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="px-6 py-2.5 rounded-full border border-brand text-brand text-sm font-semibold hover:bg-brand hover:!text-white transition-all duration-300 cursor-pointer disabled:opacity-60"
                >
                  {loadingMore ? "Loading..." : "Load More"}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxIndex !== null && items[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute top-4 left-4 z-10 text-white/70 text-sm font-medium">
            {lightboxIndex + 1} / {items.length}
          </div>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous image"
                className="absolute left-3 z-10 w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next image"
                className="absolute right-3 z-10 w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div className="relative w-full h-full max-w-5xl max-h-[88vh] mx-14">
            <SkeletonImage
              key={items[lightboxIndex].image.url}
              src={items[lightboxIndex].image.url}
              alt={`Vishwakarma Welding work ${lightboxIndex + 1}`}
              fill
              className="object-contain"
              skeletonClassName="from-zinc-800 via-zinc-700 to-zinc-800"
              unoptimized
            />
          </div>
        </div>
      )}
    </section>
  );
}
