import { useCallback, useEffect, useRef, useState } from "react";

export type GalleryShot = { src: string; srcSet?: string; photo: boolean; alt?: string };

/**
 * The product pictures, one at a time, like the old site's product page.
 * An endless loop: next on the last picture slides straight on to the first (a copy of each end
 * sits beyond the other end, and the track jumps back once the slide finishes).
 * Phones: drag/swipe sideways, dots below. Desktop: thumbnails, arrows on the picture, arrow keys.
 * Pictures always fill their frame (no bars); the frame is 3:4 like the product photos.
 */
export default function Gallery({ shots, name }: { shots: GalleryShot[]; name: string }) {
  const n = shots.length;
  const loop = n > 1;
  // position on the track: 1..n are the real pictures, 0 and n+1 the copies at either end
  const [pos, setPos] = useState(loop ? 1 : 0);
  const [anim, setAnim] = useState(false);
  const [drag, setDrag] = useState(0);
  const moving = useRef(false);
  const start = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const index = loop ? (pos - 1 + n) % n : 0;
  const slides = loop ? [shots[n - 1], ...shots, shots[0]] : shots;

  const settle = useCallback(() => {
    moving.current = false;
    setAnim(false);
    setPos((p) => (p === 0 ? n : p === n + 1 ? 1 : p));
  }, [n]);

  const go = useCallback(
    (to: number) => {
      if (!loop || moving.current) return;
      if (reduced()) {
        setAnim(false);
        setPos(((to % n) + n) % n + 1);
        return;
      }
      moving.current = true;
      setAnim(true);
      setPos(to + 1); // to may be -1 or n: those land on the copies, then settle() jumps
    },
    [loop, n]
  );

  // a slide that never fires transitionend (tab hidden, etc.) must not lock the gallery
  useEffect(() => {
    if (!anim) return;
    const t = setTimeout(settle, 700);
    return () => clearTimeout(t);
  }, [anim, pos, settle]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (!loop || moving.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    start.current = { x: e.clientX, y: e.clientY, t: performance.now(), axis: null };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (s.axis === "x") (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (s.axis === "x") setDrag(dx);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || s.axis !== "x") return setDrag(0);
    const dx = e.clientX - s.x;
    const width = stage.current?.clientWidth ?? 1;
    const fast = Math.abs(dx) / Math.max(1, performance.now() - s.t) > 0.4;
    setDrag(0);
    if (Math.abs(dx) > width * 0.18 || (fast && Math.abs(dx) > 20)) go(dx < 0 ? index + 1 : index - 1);
    else {
      setAnim(true); // spring back
      moving.current = true;
    }
  };

  if (!n) return null;

  return (
    <div className="min-w-0 md:sticky md:top-[72px] md:flex md:h-[calc(100svh-72px)] md:gap-3 md:self-start md:p-3">
      {/* thumbnails (desktop) */}
      {loop && (
        <ul className="no-scrollbar hidden w-[76px] shrink-0 flex-col gap-2 overflow-y-auto md:flex lg:w-[88px]" aria-label="Pictures">
          {shots.map((s, i) => (
            <li key={s.src + i}>
              <button
                onClick={() => go(i)}
                aria-label={`Show picture ${i + 1} of ${n}`}
                aria-current={i === index}
                className={`relative block aspect-[3/4] w-full overflow-hidden bg-ash transition-opacity duration-300 ${
                  i === index ? "opacity-100 outline outline-1 outline-offset-2 outline-bone/70" : "opacity-45 hover:opacity-80"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* the stage: full width on phones; on desktop as tall as the screen, 3:4, next to the thumbnails */}
      <div className="flex min-w-0 flex-1 items-start justify-center md:justify-start">
        <div
          ref={stage}
          className="group/stage relative aspect-[3/4] w-full overflow-hidden bg-ash md:h-full md:max-h-full md:w-auto md:max-w-full"
          aria-roledescription="carousel"
          aria-label={`${name} pictures`}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") (e.preventDefault(), go(index + 1));
            if (e.key === "ArrowLeft") (e.preventDefault(), go(index - 1));
          }}
        >
          <div
            className="flex h-full select-none [touch-action:pan-y]"
            style={{
              transform: `translate3d(calc(${-pos * 100}% + ${drag}px), 0, 0)`,
              transition: anim ? "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
            }}
            onTransitionEnd={(e) => e.target === e.currentTarget && settle()}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            {slides.map((s, i) => {
              const real = loop ? (i - 1 + n) % n : i;
              const copy = loop && (i === 0 || i === n + 1);
              return (
                <div
                  key={i}
                  role={copy ? undefined : "group"}
                  aria-roledescription={copy ? undefined : "slide"}
                  aria-label={copy ? undefined : `${real + 1} of ${n}`}
                  aria-hidden={copy || real !== index}
                  className="relative h-full w-full shrink-0"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={s.src}
                    srcSet={s.srcSet}
                    sizes="(min-width: 768px) 45vw, 100vw"
                    alt={copy ? "" : s.alt || `${name}, picture ${real + 1} of ${n}`}
                    loading={i <= 2 || copy ? "eager" : "lazy"}
                    decoding="async"
                    draggable={false}
                    className={
                      s.photo
                        ? "pointer-events-none absolute inset-0 h-full w-full object-cover"
                        : "pointer-events-none absolute inset-0 m-auto max-h-[80%] w-[78%] object-contain"
                    }
                  />
                </div>
              );
            })}
          </div>

          {loop && (
            <>
              <Arrow dir="prev" onClick={() => go(index - 1)} />
              <Arrow dir="next" onClick={() => go(index + 1)} />
              <span className="pointer-events-none absolute right-3 top-3 bg-ink/55 px-2 py-1 text-[11px] tabular-nums text-bone backdrop-blur-sm">
                {index + 1} / {n}
              </span>
            </>
          )}
        </div>
      </div>

      {/* dots (phones) */}
      {loop && (
        <div className="flex items-center justify-center gap-1.5 py-3 md:hidden" aria-hidden>
          {shots.map((s, i) => (
            <span key={s.src + i} className={`h-[3px] rounded-full transition-all duration-300 ${i === index ? "w-5 bg-bone" : "w-[6px] bg-bone/30"}`} />
          ))}
        </div>
      )}
    </div>
  );
}

function Arrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={dir === "prev" ? "Previous picture" : "Next picture"}
      className={`absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center bg-ink/45 text-bone backdrop-blur-sm transition-opacity duration-300 hover:bg-ink/80 md:size-11 md:opacity-0 md:focus-visible:opacity-100 md:group-hover/stage:opacity-100 ${
        dir === "prev" ? "left-2 md:left-3" : "right-2 md:right-3"
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <polyline points={dir === "prev" ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} />
      </svg>
    </button>
  );
}

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
