import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type GalleryShot = { src: string; srcSet?: string; photo: boolean; alt?: string };

/**
 * An endless slide track: next on the last picture slides straight on to the first.
 * A copy of each end picture sits beyond the other end; once a slide onto a copy finishes,
 * the track jumps (without animation) to the real picture.
 */
function useLoop(n: number, start = 0) {
  const loop = n > 1;
  const [pos, setPos] = useState(loop ? start + 1 : 0);
  const [anim, setAnim] = useState(false);
  const [drag, setDrag] = useState(0);
  const moving = useRef(false);
  const touch = useRef<{ x: number; y: number; t: number; axis: "x" | "y" | null } | null>(null);
  /** true right after a drag, so the click that ends it doesn't count as a click */
  const dragged = useRef(false);
  const width = useRef(1);

  const index = loop ? (pos - 1 + n) % n : 0;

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
        setPos((((to % n) + n) % n) + 1);
        return;
      }
      moving.current = true;
      setAnim(true);
      setPos(to + 1); // -1 and n land on the copies; settle() then jumps to the real picture
    },
    [loop, n]
  );

  // a slide that never fires transitionend (hidden tab, etc.) must not lock the track
  useEffect(() => {
    if (!anim) return;
    const t = setTimeout(settle, 700);
    return () => clearTimeout(t);
  }, [anim, pos, settle]);

  const handlers = {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      dragged.current = false;
      if (!loop || moving.current || (e.pointerType === "mouse" && e.button !== 0)) return;
      width.current = e.currentTarget.clientWidth || 1;
      touch.current = { x: e.clientX, y: e.clientY, t: performance.now(), axis: null };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const s = touch.current;
      if (!s) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      if (!s.axis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        s.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        if (s.axis === "x") e.currentTarget.setPointerCapture(e.pointerId);
      }
      if (s.axis === "x") {
        dragged.current = true;
        setDrag(dx);
      }
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      const s = touch.current;
      touch.current = null;
      if (!s || s.axis !== "x") return setDrag(0);
      const dx = e.clientX - s.x;
      const fast = Math.abs(dx) / Math.max(1, performance.now() - s.t) > 0.4;
      setDrag(0);
      if (Math.abs(dx) > width.current * 0.18 || (fast && Math.abs(dx) > 20)) go(dx < 0 ? index + 1 : index - 1);
      else {
        moving.current = true; // spring back
        setAnim(true);
      }
    },
  };

  const trackStyle: React.CSSProperties = {
    transform: `translate3d(calc(${-pos * 100}% + ${drag}px), 0, 0)`,
    transition: anim ? "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)" : "none",
  };
  const onTransitionEnd = (e: React.TransitionEvent) => e.target === e.currentTarget && settle();

  return { loop, index, go, handlers, trackStyle, onTransitionEnd, dragged };
}

/** pictures on the track, with the end copies when looping */
const withCopies = (shots: GalleryShot[]) => (shots.length > 1 ? [shots[shots.length - 1], ...shots, shots[0]] : shots);
const realIndex = (i: number, n: number) => (n > 1 ? (i - 1 + n) % n : i);

/**
 * The product pictures, one at a time, like the old site's product page.
 * Phones: drag/swipe sideways, dots below. Desktop: thumbnails, arrows, arrow keys.
 * Clicking a picture opens it focused, full screen: pictures only, with zoom.
 */
export default function Gallery({ shots, name }: { shots: GalleryShot[]; name: string }) {
  const n = shots.length;
  const { loop, index, go, handlers, trackStyle, onTransitionEnd, dragged } = useLoop(n);
  const [focus, setFocus] = useState<number | null>(null);

  if (!n) return null;
  const slides = withCopies(shots);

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
          className="group/stage relative aspect-[3/4] w-full overflow-hidden bg-ash md:h-full md:max-h-full md:w-auto md:max-w-full"
          aria-roledescription="carousel"
          aria-label={`${name} pictures`}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") (e.preventDefault(), go(index + 1));
            if (e.key === "ArrowLeft") (e.preventDefault(), go(index - 1));
            if (e.key === "Enter") (e.preventDefault(), setFocus(index));
          }}
        >
          <div
            className="flex h-full cursor-zoom-in select-none [touch-action:pan-y]"
            style={trackStyle}
            onTransitionEnd={onTransitionEnd}
            {...handlers}
            onPointerCancel={handlers.onPointerUp}
            onClick={() => {
              if (dragged.current) return;
              setFocus(index);
            }}
          >
            {slides.map((s, i) => {
              const real = realIndex(i, n);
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

      {focus !== null &&
        createPortal(
          <Focus
            shots={shots}
            name={name}
            start={focus}
            onClose={(i) => {
              setFocus(null);
              if (i !== index) go(i);
            }}
          />,
          document.body
        )}
    </div>
  );
}

function Arrow({ dir, onClick, big = false }: { dir: "prev" | "next"; onClick: () => void; big?: boolean }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={dir === "prev" ? "Previous picture" : "Next picture"}
      className={`absolute top-1/2 z-10 grid -translate-y-1/2 place-items-center bg-ink/45 text-bone backdrop-blur-sm transition-opacity duration-300 hover:bg-ink/80 ${
        big
          ? `size-11 md:size-12 ${dir === "prev" ? "left-3 md:left-5" : "right-3 md:right-5"}`
          : `size-10 md:size-11 md:opacity-0 md:focus-visible:opacity-100 md:group-hover/stage:opacity-100 ${dir === "prev" ? "left-2 md:left-3" : "right-2 md:right-3"}`
      }`}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <polyline points={dir === "prev" ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} />
      </svg>
    </button>
  );
}

const ZOOM = 2.5;

/**
 * The focused view: full screen on black, pictures only (no product text). Loops like the stage,
 * swipe or arrows to move, click or tap a picture to zoom in (move the pointer, or drag, to look
 * around), again to zoom out. X or Esc closes.
 */
function Focus({ shots, name, start, onClose }: { shots: GalleryShot[]; name: string; start: number; onClose: (index: number) => void }) {
  const n = shots.length;
  const { loop, index, go, handlers, trackStyle, onTransitionEnd, dragged } = useLoop(n, start);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const pan = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const indexRef = useRef(index);
  indexRef.current = index;
  const closeBtn = useRef<HTMLButtonElement>(null);

  const move = (to: number) => {
    setZoom(false);
    go(to);
  };

  useEffect(() => {
    closeBtn.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // capture, so Esc closes this and not the product page underneath
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose(indexRef.current);
      } else if (e.key === "ArrowRight") {
        setZoom(false);
        go(indexRef.current + 1);
      } else if (e.key === "ArrowLeft") {
        setZoom(false);
        go(indexRef.current - 1);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pointAt = (el: HTMLElement, x: number, y: number) => {
    const r = el.getBoundingClientRect();
    return { x: Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100)), y: Math.min(100, Math.max(0, ((y - r.top) / r.height) * 100)) };
  };

  const slides = withCopies(shots);

  return (
    <div role="dialog" aria-modal="true" aria-label={`${name}, pictures`} data-lenis-prevent className="fixed inset-0 z-[95] bg-[#050505]">
      <div className="h-full overflow-hidden">
        <div
          className={`flex h-full select-none ${zoom ? "[touch-action:none]" : "[touch-action:pan-y]"}`}
          style={trackStyle}
          onTransitionEnd={onTransitionEnd}
          {...(zoom ? {} : handlers)}
          onPointerCancel={zoom ? undefined : handlers.onPointerUp}
        >
          {slides.map((s, i) => {
            const real = realIndex(i, n);
            const current = real === index && !(loop && (i === 0 || i === n + 1));
            return (
              <div key={i} className="relative h-full w-full shrink-0 overflow-hidden" aria-hidden={!current}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.src}
                  srcSet={s.srcSet}
                  sizes={current && zoom ? "250vw" : "100vw"}
                  alt={current ? s.alt || `${name}, picture ${real + 1} of ${n}` : ""}
                  loading={Math.abs(real - start) <= 1 ? "eager" : "lazy"}
                  decoding="async"
                  draggable={false}
                  onClick={(e) => {
                    if (!current || dragged.current) return;
                    if (!zoom) setOrigin(pointAt(e.currentTarget, e.clientX, e.clientY));
                    setZoom((z) => !z);
                  }}
                  onPointerDown={(e) => {
                    if (!zoom || !current) return;
                    pan.current = { x: e.clientX, y: e.clientY, ox: origin.x, oy: origin.y };
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (!zoom || !current) return;
                    const el = e.currentTarget;
                    if (e.pointerType === "mouse" && !pan.current) {
                      setOrigin(pointAt(el, e.clientX, e.clientY)); // desktop: look where the pointer is
                    } else if (pan.current) {
                      // touch: drag the picture around
                      const r = el.getBoundingClientRect();
                      const p = pan.current;
                      const x = p.ox - ((e.clientX - p.x) / r.width) * 100 * (1 / (ZOOM - 1)) * 1.6;
                      const y = p.oy - ((e.clientY - p.y) / r.height) * 100 * (1 / (ZOOM - 1)) * 1.6;
                      if (Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y) > 4) dragged.current = true;
                      setOrigin({ x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) });
                    }
                  }}
                  onPointerUp={() => {
                    pan.current = null;
                    setTimeout(() => (dragged.current = false), 0);
                  }}
                  style={current ? { transformOrigin: `${origin.x}% ${origin.y}%`, transform: zoom ? `scale(${ZOOM})` : "scale(1)" } : undefined}
                  className={`absolute inset-0 h-full w-full object-contain transition-transform duration-300 ease-out ${
                    current ? (zoom ? "cursor-zoom-out" : "cursor-zoom-in") : ""
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      <button
        ref={closeBtn}
        onClick={() => onClose(index)}
        className="absolute right-3 top-3 z-10 grid size-11 place-items-center bg-ink/60 text-[22px] leading-none text-bone backdrop-blur-sm hover:bg-ink md:right-5 md:top-5"
        aria-label="Close pictures"
      >
        ×
      </button>
      {loop && !zoom && (
        <>
          <Arrow dir="prev" big onClick={() => move(index - 1)} />
          <Arrow dir="next" big onClick={() => move(index + 1)} />
        </>
      )}
      {loop && (
        <p className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 text-[12px] tabular-nums text-bone/70">
          {index + 1} / {n}
        </p>
      )}
    </div>
  );
}

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
