"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import { SkeletonVideo } from "@/components/common/SkeletonMedia";
import { getVideos } from "@/apis/videos";
import type { ServerVideoItem } from "@/lib/serverApi";

interface VideoSectionProps {
  initialVideos?: ServerVideoItem[];
  hasInitialData?: boolean;
}

export default function VideoSection({
  initialVideos = [],
  hasInitialData = false,
}: VideoSectionProps) {
  const [videos, setVideos] = useState<ServerVideoItem[]>(initialVideos);
  const [loading, setLoading] = useState(!hasInitialData);
  const [activeVideo, setActiveVideo] = useState<ServerVideoItem | null>(null);

  // Fallback client fetch if backend was temporarily unreachable during SSR
  useEffect(() => {
    if (hasInitialData) return;
    let cancelled = false;

    getVideos({ page: 1, limit: 6, isActive: "true" })
      .then((res) => {
        if (cancelled) return;
        const data = (Array.isArray(res?.data) ? res.data : []).filter(
          (v: ServerVideoItem) => Boolean(v?.video?.url)
        );
        setVideos(data);
      })
      .catch(() => {
        if (!cancelled) setVideos([]);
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

  if (!loading && videos.length === 0) return null;

  return (
    <section
      className="bg-slate-50 py-14 px-6 md:px-12 font-sans"
      aria-label="Our Work in Action — Welding videos"
    >
      <div className="max-w-7xl mx-auto flex flex-col gap-10">
        <div className="text-center">
          <div className="w-12 h-0.75 bg-brand rounded-full mx-auto mb-4" />
          <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
            Our Work in <span className="text-brand">Action</span>
          </h2>
          <p className="mt-3 text-sm text-slate-500 max-w-xl mx-auto">
            Hamare skilled welders aur fabricators ka real kaam dekho — gate
            manufacturing, steel welding, grill work aur bahut kuch, Khadda,
            Kushinagar se.
          </p>
        </div>

        {/* Pure video-only grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="w-full aspect-video rounded-xl bg-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : (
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
        )}

        <div className="flex justify-center">
          <Link
            href="/videos"
            className="inline-flex items-center gap-2 px-8 py-3 bg-brand text-white font-bold text-sm rounded-md shadow-lg shadow-brand/20 hover:bg-brand-hover transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <Play className="w-4 h-4 fill-white" />
            View All Videos
          </Link>
        </div>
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
