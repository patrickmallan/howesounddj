"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

type AmbientDanceMontageProps = {
  fingerprintClassName: string;
  logoClassName: string;
  posterSrc?: string;
  videoSrc?: string;
};

export function AmbientDanceMontage({
  fingerprintClassName,
  logoClassName,
  posterSrc = "/images/home/hsdj-hero-montage-poster-v1.jpg",
  videoSrc = "/videos/hsdj-hero-montage-web-v1.mp4",
}: AmbientDanceMontageProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const syncPlayback = () => {
      if (!visible || document.hidden || reducedMotion.matches) {
        video.pause();
        return;
      }
      if (!video.hasAttribute("src")) video.src = videoSrc;
      void video.play().catch(() => undefined);
    };

    // Give the still a head start. The much larger movie waits for visibility.
    const prepare = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      video.poster = posterSrc;
      prepare.disconnect();
    }, { rootMargin: "1100px 0px" });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !video.poster) video.poster = posterSrc;
      syncPlayback();
    });
    prepare.observe(video);
    observer.observe(video);
    reducedMotion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      prepare.disconnect();
      observer.disconnect();
      reducedMotion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [posterSrc, videoSrc]);

  return (
    <>
      <video
        ref={videoRef}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className={logoClassName} aria-hidden="true">
        <span data-video-overlay-mountains>
          <Image src="/images/logo/elements/hsdj-mountain-backdrop-v5.svg" alt="" fill sizes="(max-width: 700px) 100vw, 1240px" />
        </span>
        <span data-video-overlay-sasquatch>
          <Image src="/images/logo/characters/hsdj-sasquatch-patrick-pose-v1-transparent.png" alt="" fill sizes="(max-width: 700px) 70vw, 850px" />
        </span>
        <span data-video-overlay-title><b>Howe Sound</b><i>Wedding DJ</i></span>
        <span className={fingerprintClassName}>
          <Image
            src="/images/logo/elements/hsdj-fingerprint-disc-v1.png"
            alt=""
            fill
            sizes="14vw"
          />
        </span>
      </div>
    </>
  );
}
