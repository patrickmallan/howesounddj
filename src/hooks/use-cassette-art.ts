"use client";

import { useEffect, useRef } from "react";

// Fetch the skins ahead of a fast scroll, but animate only while visible.
export function useCassetteArt() {
  const machine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = machine.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      element?.setAttribute("data-art-ready", "true");
      element?.setAttribute("data-motion-active", "true");
      return;
    }

    const artObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.setAttribute("data-art-ready", "true");
          artObserver.disconnect();
        }
      },
      { rootMargin: "1400px 0px" },
    );
    const motionObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) element.setAttribute("data-motion-active", "true");
      else element.removeAttribute("data-motion-active");
    });

    artObserver.observe(element);
    motionObserver.observe(element);
    return () => {
      artObserver.disconnect();
      motionObserver.disconnect();
    };
  }, []);

  return machine;
}
