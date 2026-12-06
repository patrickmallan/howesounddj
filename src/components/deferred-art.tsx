"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Props = {
  className: string;
  desktopSrc: string;
  mobileSrc?: string;
  sizes?: string;
  leadPx?: number;
  warmOnLoad?: boolean;
};

function Artwork({ desktopSrc, mobileSrc, sizes }: Pick<Props, "desktopSrc" | "mobileSrc" | "sizes">) {
  if (sizes) {
    // The observer already gates these requests. Avoid a second wait for native lazy loading.
    return <Image src={desktopSrc} alt="" fill sizes={sizes} loading="eager" fetchPriority="low" />;
  }

  return (
    <picture>
      {mobileSrc ? <source media="(max-width: 700px)" srcSet={mobileSrc} /> : null}
      {/* These are pre-compressed CSS-scale textures; activation timing matters more than a second optimizer pass. */}
      <img src={desktopSrc} alt="" loading="eager" decoding="async" fetchPriority="low" />
    </picture>
  );
}

export function DeferredArt({ className, desktopSrc, mobileSrc, sizes, leadPx, warmOnLoad = false }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = container.current;
    let warmFrame = 0;
    const warm = () => {
      // Let the opening image paint before starting this below-the-fold transfer.
      warmFrame = requestAnimationFrame(() => setVisible(true));
    };
    if (warmOnLoad) {
      if (document.readyState === "complete") warm();
      else window.addEventListener("load", warm, { once: true });
    }
    if (!element || typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => {
        cancelAnimationFrame(frame);
        cancelAnimationFrame(warmFrame);
        window.removeEventListener("load", warm);
      };
    }
    // The opening mobile backdrop is only ~860px below the fold. Keep
    // it out of the initial hero transfer until the first short scroll.
    const rootMargin = `${leadPx ?? (mobileSrc ? 760 : 1100)}px 0px`;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(warmFrame);
      window.removeEventListener("load", warm);
    };
  }, [mobileSrc, leadPx, warmOnLoad]);

  return (
    <div ref={container} className={className} aria-hidden="true">
      {visible ? <Artwork desktopSrc={desktopSrc} mobileSrc={mobileSrc} sizes={sizes} /> : null}
      <noscript><Artwork desktopSrc={desktopSrc} mobileSrc={mobileSrc} sizes={sizes} /></noscript>
    </div>
  );
}
