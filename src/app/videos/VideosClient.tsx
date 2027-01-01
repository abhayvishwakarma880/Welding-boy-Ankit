"use client";

import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import { SkeletonVideo } from "@/components/common/SkeletonMedia";
import { getVideos } from "@/apis/videos";
import type { ServerVideoItem } from "@/lib/serverApi";

interface VideosClientProps {
  initialVideos: ServerVideoItem[];
  initialTotalVideos: number;
  initialTotalPages: number;
  hasInitialData: boolean;
}

export default function VideosClient({
  initialVideos,
  initialTotalVideos,
  initialTotalPages,
  hasInitialData,
}: VideosClientProps) {
  const [videos, setVideos] = useState<ServerVideoItem[]>(initialVideos);
  const [totalVideos, setTotalVideos] = useState(initialTotalVideos);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [loading, setLoading] = useState(!hasInitialData);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeVideo, setActiveVideo] = useState<ServerVideoItem | null>(null);

  // Fallback client fetch if backend was temporarily unreachable during SSR
  useEffect(() => {
    if (hasInitialData) return;
    let cancelled = false;

    getVideos({ page: 1, limit: 12, isActive: "true" })
      .then((res) => {
        if (cancelled) return;
        const data = (Array.isArray(res?.data) ? res.data : []).filter(
          (v: ServerVideoItem) => Boolean(v?.video?.url)
        );
        setVideos(data);
        setTotalVideos(res?.pagination?.total ?? data.length);
        setTotalPages(res?.pagination?.totalPages || 1);
      })
      .catch(() => {
        if (!cancelled) {
          setVideos([]);
          setTotalVideos(0);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hasInitialData]);

  useEffect(() => {
    if (!activeVideo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveVideo(null);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeVideo]);

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    const nextPage = page + 1;
    try {
      setLoadingMore(true);
      const res = await getVideos({ page: nextPage, limit: 12, isActive: "true" });
      const data = (Array.isArray(res?.data) ? res.data : []).filter(
        (v: ServerVideoItem) => Boolean(v?.video?.url)
      );
      setVideos((prev) => [...prev, ...data]);
      setPage(nextPage);
      setTotalVideos(res?.pagination?.total ?? totalVideos);
      setTotalPages(res?.pagination?.totalPages || totalPages);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <section className="py-6 sm:py-8 px-4 sm:px-6 md:px-10 font-sans">
      <div className="max-w-7xl mx-auto">
        {!loading && videos.length > 0 && (
          <p className="text-xs text-slate-400 font-medium mb-4">
            {totalVideos} {totalVideos === 1 ? "video" : "videos"}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="w-full aspect-video rounded-xl bg-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-24 text-slate-400">
            <Play className="w-10 h-10 mx-auto mb-4 opacity-30" />
            <p className="text-sm font-semibold">
              Koi video available nahi hai abhi.
            </p>
          </div>
        ) : (
          <>
            {/* Pure video-only grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {videos.map((item, idx) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setActiveVideo(item)}
                  aria-label={`Play work video ${idx + 1}`}
                  className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-900 shadow-sm group cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand"
                >
                  <SkeletonVideo
                    src={item.video.url}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    skeletonClassName="from-slate-800 via-slate-700 to-slate-800"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-300 flex items-center justify-center">
                    <span className="w-12 h-12 rounded-full bg-white/90 text-brand flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 shadow-lg">
                      <Play className="w-5 h-5 fill-brand ml-0.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {loadingMore && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={`more-${i}`}
                    className="w-full aspect-video rounded-xl bg-slate-200 animate-pulse"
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

      {/* Fullscreen Video Lightbox */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setActiveVideo(null)}
        >
          <button
            type="button"
            onClick={() => setActiveVideo(null)}
            aria-label="Close video"
            className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="relative w-full max-w-5xl min-h-[240px]"
            onClick={(e) => e.stopPropagation()}
          >
            <SkeletonVideo
              key={activeVideo.video.url}
              src={activeVideo.video.url}
              controls
              autoPlay
              playsInline
              skeletonClassName="from-zinc-800 via-zinc-700 to-zinc-800 rounded-xl"
              className="w-full max-h-[85vh] rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </section>
  );
}
