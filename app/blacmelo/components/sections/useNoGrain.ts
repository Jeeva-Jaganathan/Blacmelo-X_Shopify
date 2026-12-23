import { useEffect, type RefObject } from "react";

/** The film grain lifts while a section fills the middle of the screen, so its photos show clean. */
export function useNoGrain(section: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = section.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) document.documentElement.dataset.noGrain = "";
        else delete document.documentElement.dataset.noGrain;
      },
      { rootMargin: "-25% 0px -25% 0px" }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      delete document.documentElement.dataset.noGrain;
    };
  }, [section]);
}
