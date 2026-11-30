import { useCallback, useEffect, useRef, useState } from "react";

export type GalleryShot = { src: string; srcSet?: string; photo: boolean; alt?: string };

/**
 * The product pictures, one at a time, like the old site's product page.
 * Phones: swipe sideways (native scroll-snap, so it follows the finger), dots and a counter below.
 * Desktop: thumbnails down the side, arrows on the picture, arrow keys, and a click opens it full screen.
 */
export default function Gallery({ shots, name }: { shots: GalleryShot[]; name: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState<number | null>(null);
  const n = shots.length;

  const go = useCallback(
    (i: number, smooth = true) => {
      const el = track.current;
      if (!el || !n) return;
      const next = (i + n) % n;
      el.scrollTo({ left: next * el.clientWidth, behavior: smooth && !reduced() ? "smooth" : "auto" });
      setIndex(next);
    },
    [n]
  );

  // follow the swipe
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
    if (i !== index) setIndex(Math.min(n - 1, Math.max(0, i)));
  };

  // keep the current picture in place when the window is resized
  useEffect(() => {
    const onResize = () => go(index, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [go, index]);

  if (!n) return null;

  return (
    <div className="md:sticky md:top-[72px] md:grid md:h-[calc(100svh-72px)] md:self-start md:grid-cols-[76px_1fr] md:gap-3 md:p-3 lg:grid-cols-[88px_1fr]">
      {/* thumbnails (desktop) */}
      <ul className="no-scrollbar hidden flex-col gap-2 overflow-y-auto md:flex" aria-label="Pictures">
        {shots.map((s, i) => (
          <li key={s.src}>
            <button
              onClick={() => go(i)}
              aria-label={`Show picture ${i + 1} of ${n}`}
              aria-current={i === index}
              className={`relative block aspect-[3/4] w-full overflow-hidden bg-ash transition-opacity duration-300 ${
                i === index ? "opacity-100 outline outline-1 outline-offset-2 outline-bone/70" : "opacity-45 hover:opacity-80"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.src}
                alt=""
                loading="lazy"
                decoding="async"
                className={s.photo ? "absolute inset-0 h-full w-full object-cover" : "absolute inset-0 m-auto max-h-[80%] w-[78%] object-contain"}
              />
            </button>
          </li>
        ))}
      </ul>

      {/* the stage */}
      <div className="group/stage relative min-h-0" aria-roledescription="carousel" aria-label={`${name} pictures`}>
        <div
          ref={track}
          onScroll={onScroll}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") (e.preventDefault(), go(index + 1));
            if (e.key === "ArrowLeft") (e.preventDefault(), go(index - 1));
          }}
          className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-none [touch-action:pan-x_pan-y]"
        >
          {shots.map((s, i) => (
            <div
              key={s.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${n}`}
              className="relative aspect-[3/4] w-full shrink-0 snap-center snap-always overflow-hidden bg-ash md:aspect-auto md:h-full"
            >
              <button onClick={() => setFull(i)} className="absolute inset-0 block cursor-zoom-in" aria-label={`Open picture ${i + 1} full screen`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.src}
                  srcSet={s.srcSet}
                  sizes="(min-width: 768px) 55vw, 100vw"
                  alt={s.alt || `${name}, picture ${i + 1} of ${n}`}
                  loading={i < 2 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  className={
                    s.photo
                      ? "absolute inset-0 h-full w-full object-cover md:object-contain"
                      : "absolute inset-0 m-auto max-h-[80%] w-[78%] object-contain"
                  }
                />
              </button>
            </div>
          ))}
        </div>

        {n > 1 && (
          <>
            <Arrow dir="prev" onClick={() => go(index - 1)} />
            <Arrow dir="next" onClick={() => go(index + 1)} />
            <span className="pointer-events-none absolute right-3 top-3 bg-ink/55 px-2 py-1 text-[11px] tabular-nums text-bone backdrop-blur-sm">
              {index + 1} / {n}
            </span>
          </>
        )}
      </div>

      {/* dots (phones) */}
      {n > 1 && (
        <div className="flex items-center justify-center gap-1.5 py-3 md:hidden" aria-hidden>
          {shots.map((s, i) => (
            <span key={s.src} className={`h-[3px] rounded-full transition-all duration-300 ${i === index ? "w-5 bg-bone" : "w-[6px] bg-bone/30"}`} />
          ))}
        </div>
      )}

      {full !== null && (
        <Fullscreen
          shots={shots}
          name={name}
          start={full}
          onClose={(i) => {
            setFull(null);
            go(i, false);
          }}
        />
      )}
    </div>
  );
}

function Arrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous picture" : "Next picture"}
      className={`absolute top-1/2 hidden size-11 -translate-y-1/2 place-items-center bg-ink/55 text-bone opacity-0 backdrop-blur-sm transition-opacity duration-300 hover:bg-ink/80 focus-visible:opacity-100 group-hover/stage:opacity-100 md:grid ${
        dir === "prev" ? "left-3" : "right-3"
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <polyline points={dir === "prev" ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} />
      </svg>
    </button>
  );
}

/** Full screen: the same swipe, on black, pictures shown whole */
function Fullscreen({ shots, name, start, onClose }: { shots: GalleryShot[]; name: string; start: number; onClose: (i: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  const n = shots.length;
  const indexRef = useRef(start);
  indexRef.current = index;

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const next = (i + n) % n;
      el.scrollTo({ left: next * el.clientWidth, behavior: reduced() ? "auto" : "smooth" });
      setIndex(next);
    },
    [n]
  );

  useEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
    el?.focus();
    // capture first, so Escape closes this and not the product page under it
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose(indexRef.current);
      }
      if (e.key === "ArrowRight") go(indexRef.current + 1);
      if (e.key === "ArrowLeft") go(indexRef.current - 1);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${name}, full screen`} data-lenis-prevent className="fixed inset-0 z-[90] bg-ink">
      <div
        ref={track}
        tabIndex={-1}
        onScroll={() => {
          const el = track.current;
          if (el) setIndex(Math.min(n - 1, Math.max(0, Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))));
        }}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto outline-none"
      >
        {shots.map((s, i) => (
          <div key={s.src} className="relative h-full w-full shrink-0 snap-center snap-always">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.src}
              srcSet={s.srcSet}
              sizes="100vw"
              alt={s.alt || `${name}, picture ${i + 1} of ${n}`}
              loading={Math.abs(i - start) < 2 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full object-contain"
            />
          </div>
        ))}
      </div>
      <button
        onClick={() => onClose(index)}
        className="absolute right-4 top-4 grid size-11 place-items-center bg-ink/60 text-[20px] text-bone backdrop-blur-sm hover:bg-ink"
        aria-label="Close full screen"
      >
        ×
      </button>
      {n > 1 && (
        <>
          <button onClick={() => go(index - 1)} aria-label="Previous picture" className="absolute left-4 top-1/2 hidden size-12 -translate-y-1/2 place-items-center bg-ink/60 text-bone hover:bg-ink md:grid">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><polyline points="15 18 9 12 15 6" /></svg>
          </button>
          <button onClick={() => go(index + 1)} aria-label="Next picture" className="absolute right-4 top-1/2 hidden size-12 -translate-y-1/2 place-items-center bg-ink/60 text-bone hover:bg-ink md:grid">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><polyline points="9 18 15 12 9 6" /></svg>
          </button>
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-[12px] tabular-nums text-bone/70">
            {index + 1} / {n}
          </p>
        </>
      )}
    </div>
  );
}

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
