"use client";

import { useEffect, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";

interface SkeletonImageProps extends Omit<ImageProps, "onLoad" | "onError"> {
  skeletonClassName?: string;
}

export function SkeletonImage({
  className = "",
  skeletonClassName = "",
  alt,
  src,
  ...props
}: SkeletonImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Handle images already cached by the browser before hydration
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      const id = requestAnimationFrame(() => setLoaded(true));
      return () => cancelAnimationFrame(id);
    }
  }, [src]);

  return (
    <>
      {!loaded && !failed && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 animate-pulse ${skeletonClassName}`}
        />
      )}
      <Image
        ref={imgRef}
        src={src}
        alt={alt}
        {...props}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setFailed(true);
          setLoaded(true);
        }}
        className={`transition-opacity duration-500 ${
          loaded ? "opacity-100" : "opacity-0"
        } ${className}`}
      />
    </>
  );
}

interface SkeletonVideoProps
  extends React.VideoHTMLAttributes<HTMLVideoElement> {
  skeletonClassName?: string;
}

export function SkeletonVideo({
  className = "",
  skeletonClassName = "",
  src,
  ...props
}: SkeletonVideoProps) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (vid && vid.readyState >= 2) {
      const id = requestAnimationFrame(() => setReady(true));
      return () => cancelAnimationFrame(id);
    }
  }, [src]);

  return (
    <>
      {!ready && !failed && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 animate-pulse ${skeletonClassName}`}
        />
      )}
      <video
        ref={videoRef}
        src={src}
        {...props}
        onLoadedData={() => setReady(true)}
        onCanPlay={() => setReady(true)}
        onError={() => {
          setFailed(true);
          setReady(true);
        }}
        className={`transition-opacity duration-500 ${
          ready ? "opacity-100" : "opacity-0"
        } ${className}`}
      />
    </>
  );
}
