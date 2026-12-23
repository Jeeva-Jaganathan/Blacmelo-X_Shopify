import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useRef, useState } from "react";
import type { Piece } from "~/blacmelo/data/catalogue";
import { formatPrice } from "~/blacmelo/data/products";
import { useSiteText } from "~/lib/siteText";
import { useStore } from "../providers/Store";
import { useSmooth } from "../providers/SmoothScroll";
import { openCollection, openProduct } from "../collection/route";
import { useNoGrain } from "./useNoGrain";

if (typeof window !== "undefined") gsap.registerPlugin(useGSAP, ScrollTrigger);

const SECTION_ID = "pants-drop";

/** Each visitor unzips it once; from then on this browser shows the section open. */
const UNZIPPED_KEY = "bm:pants-unzipped";
let unzipped = false; // for this visit, when the browser won't store it
const wasUnzipped = () => {
  try {
    return unzipped || localStorage.getItem(UNZIPPED_KEY) === "1";
  } catch {
    return unzipped;
  }
};
const rememberUnzipped = () => {
  unzipped = true;
  try {
    localStorage.setItem(UNZIPPED_KEY, "1");
  } catch {
    // storage blocked: it stays open until they leave
  }
};

/** The pants on sale in Shopify that have photos; pieces with stock first. */
function usePants(): Piece[] {
  const { pieces } = useStore();
  return pieces
    .filter((p) => p.category === "pants" && p.media?.length)
    .sort((a, b) => Number(!!a.soldOut) - Number(!!b.soldOut));
}

/* ------------------------------------------------------------------ the zip */

/** how much of the pinned scroll opens the zip; the rest holds the open stage */
const OPEN_BY = 0.8;
/** how much of the opening is the pull travelling down; then the two sides leave */
const PULL_BY = 0.72;
/** the pull starts and ends its run at these heights (fractions of the screen) */
const PULL_FROM = 0.3;
const PULL_TO = 1.12;
const TOOTH = 11;

/** half the opening at height y, for progress p (0 closed, 1 open) */
function halfGap(y: number, p: number, w: number, h: number) {
  const pull = pullY(p, h);
  const run = Math.min(1, p / PULL_BY);
  const leave = Math.max(0, (p - PULL_BY) / (1 - PULL_BY));
  const above = Math.max(0, pull - y) / pull;
  // even shut, the cloth falls open a little above the pull
  const spread = Math.min(w * 0.42, 420) * run + Math.min(w * 0.05, 34);
  return spread * Math.pow(above, 1.55) + leave * leave * (w / 2 + 40);
}
const pullY = (p: number, h: number) => h * (PULL_FROM + (PULL_TO - PULL_FROM) * Math.min(1, p / PULL_BY));

/** one side of the cloth, as a clip-path */
function sidePath(side: -1 | 1, p: number, w: number, h: number) {
  const pts: string[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const y = (h * i) / steps;
    pts.push(`${(w / 2 + side * halfGap(y, p, w, h)).toFixed(1)}px ${y.toFixed(1)}px`);
  }
  const edge = side < 0 ? 0 : w;
  return `polygon(${edge}px 0px, ${pts.join(", ")}, ${edge}px ${h}px)`;
}

/** the metal teeth and the wine topstitching, along both edges of the cloth */
function drawZip(ctx: CanvasRenderingContext2D, p: number, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const pull = pullY(p, h);
  for (const side of [-1, 1] as const) {
    const at = (y: number, off: number) => w / 2 + side * (halfGap(y, p, w, h) + off);
    // the tape the teeth sit on
    ctx.beginPath();
    for (let y = -10; y <= h + 10; y += 10) ctx.lineTo(at(y, 7), y);
    ctx.strokeStyle = "#050505";
    ctx.lineWidth = 14;
    ctx.stroke();
    // topstitching: two rows, in wine
    ctx.setLineDash([9, 5]);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#8d2a4a";
    for (const off of [24, 32]) {
      ctx.beginPath();
      for (let y = -10; y <= h + 10; y += 10) ctx.lineTo(at(y, off), y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // teeth: locked together below the pull, bare above it
    for (let i = 0, y = side < 0 ? 0 : TOOTH / 2; y < h; i++, y += TOOTH) {
      const x = at(y, 0);
      if (x < -20 || x > w + 20) continue;
      const slope = (halfGap(y + 2, p, w, h) - halfGap(y - 2, p, w, h)) / 4;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-side * Math.atan(slope));
      ctx.fillStyle = "#77736c";
      ctx.fillRect(side < 0 ? -8 : -4, -2.6, 12, 5.2);
      ctx.fillStyle = y < pull ? "#d9d4ca" : "#b9b4aa";
      ctx.fillRect(side < 0 ? -8 : -4, -2.6, 12, 2);
      ctx.restore();
    }
  }
}

/* -------------------------------------------------------------- the section */

/**
 * The new drop: the pants, behind a zip. Scrolling runs the zip down, and so does dragging the pull
 * (which scrolls the page), so the two never disagree. Behind it: the jeans, their close-ups, and
 * sizes that go straight into the bag. It opens once per visitor and never closes again. Without JavaScript or with reduced motion it is simply open.
 * Everything shown comes from Shopify; with no pants on sale the section isn't there.
 */
export default function PantsDrop() {
  const pants = usePants();
  if (!pants.length) return null;
  return <Stage pants={pants} />;
}

function Stage({ pants }: { pants: Piece[] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const { scrollTo, jump } = useSmooth();
  useNoGrain(root);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        if (wasUnzipped()) return;
        const q = gsap.utils.selector(root);
        const sides = q("[data-zip-side]") as HTMLElement[];
        const words = q("[data-zip-word]") as HTMLElement[];
        const pull = q("[data-zip-pull]")[0] as HTMLElement;
        const canvas = q("[data-zip-teeth]")[0] as HTMLCanvasElement;
        const photo = q("[data-zip-photo]")[0] as HTMLElement;
        const inside = q("[data-zip-inside]")[0] as HTMLElement;
        const cloth = q("[data-zip-cloth]")[0] as HTMLElement;
        const ctx = canvas.getContext("2d")!;
        let w = 0, h = 0;

        const draw = (p: number) => {
          cloth.style.visibility = p >= 1 ? "hidden" : "visible";
          // nothing behind the cloth can be focused or pressed until it shows
          inside.inert = p < PULL_BY;
          photo.style.transform = `scale(${1.12 - 0.12 * p})`;
          if (p >= 1) return;
          sides[0].style.clipPath = sidePath(-1, p, w, h);
          sides[1].style.clipPath = sidePath(1, p, w, h);
          words[0].style.transform = `translateX(${-p * w * 0.22}px)`;
          words[1].style.transform = `translateX(${p * w * 0.22}px)`;
          pull.style.transform = `translate(-50%, ${pullY(p, h)}px)`;
          drawZip(ctx, p, w, h);
        };
        let open = false;
        const progress = (st: ScrollTrigger) => {
          const p = Math.min(1, st.progress / OPEN_BY);
          if (p >= 1 && !open) {
            // open for good: scrolling back up no longer zips it
            open = true;
            rememberUnzipped();
            ScrollTrigger.addEventListener("scrollEnd", settle);
          }
          return open ? 1 : p;
        };
        // once the page rests, drop the extra scroll the zip needed, without anything moving on screen
        const settle = () => {
          ScrollTrigger.removeEventListener("scrollEnd", settle);
          const y = window.scrollY;
          const spare = root.current!.offsetHeight - stage.current!.offsetHeight;
          const past = gsap.utils.clamp(0, spare, y - st.start);
          trigger.current = null;
          st.kill();
          delete root.current!.dataset.zip;
          jump(y - past);
          ScrollTrigger.refresh();
        };
        const size = () => {
          w = stage.current!.clientWidth;
          h = stage.current!.clientHeight;
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        root.current!.dataset.zip = "on";
        size();
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (s) => draw(progress(s)),
          onRefresh: (s) => {
            size();
            draw(progress(s));
          },
        });
        trigger.current = st;
        draw(progress(st));
        return () => {
          ScrollTrigger.removeEventListener("scrollEnd", settle);
          trigger.current = null;
          delete root.current?.dataset.zip;
          inside.inert = false;
          photo.style.transform = "";
        };
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  /** the page position where the zip is at p */
  const scrollFor = (p: number) => {
    const st = trigger.current!;
    return st.start + (st.end - st.start) * OPEN_BY * p;
  };
  const open = () => trigger.current && scrollTo(scrollFor(1) + 2);

  // dragging the pull scrolls the page to match; letting go finishes the job, or zips it back up
  const drag = useRef<{ dy: number; p: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const st = trigger.current;
    if (!st || e.button !== 0) return;
    const p = Math.min(1, st.progress / OPEN_BY);
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { dy: e.clientY - pullY(p, stage.current!.clientHeight), p, moved: false };
    dragged.current = false;
  };
  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || !trigger.current) return;
    const h = stage.current!.clientHeight;
    const p = gsap.utils.clamp(0, PULL_BY, (((e.clientY - d.dy) / h - PULL_FROM) / (PULL_TO - PULL_FROM)) * PULL_BY);
    if (!d.moved && Math.abs(p - d.p) < 0.01) return;
    d.moved = dragged.current = true;
    d.p = p;
    jump(scrollFor(p));
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    if (d.p > 0.18) open();
    else scrollTo(scrollFor(0));
  };

  return (
    <section
      ref={root}
      id={SECTION_ID}
      aria-labelledby={`${SECTION_ID}-title`}
      className="group/zip relative bg-ink text-bone data-[zip=on]:h-[230svh]"
    >
      <div ref={stage} className="sticky top-0 isolate h-[100svh] min-h-[620px] overflow-hidden">
        <Inside pants={pants} />

        {/* the cloth: two sides of black denim, closed by the zip */}
        <div data-zip-cloth className="pointer-events-none absolute inset-0 z-20 hidden group-data-[zip=on]/zip:block">
          {(["New", "Drop"] as const).map((word, i) => (
            <div key={word} data-zip-side className="bm-denim absolute inset-0" aria-hidden>
              <p
                data-zip-word
                className={`wordmark absolute top-[56%] text-[10.4vw] text-bone md:text-[clamp(4rem,10.5vw,12rem)] ${
                  i === 0 ? "right-[calc(50%+42px)] md:right-[calc(50%+64px)]" : "left-[calc(50%+42px)] md:left-[calc(50%+64px)]"
                }`}
              >
                {word}
              </p>
            </div>
          ))}
          <canvas data-zip-teeth className="absolute inset-0 h-full w-full" aria-hidden />
          <button
            type="button"
            data-zip-pull
            // without this Lenis cancels our scroll when the finger lifts
            data-lenis-prevent-touch
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClick={() => {
              if (!dragged.current) open();
              dragged.current = false;
            }}
            aria-label="Unzip to see the new drop"
            className="pointer-events-auto absolute left-1/2 top-0 h-[190px] w-[96px] cursor-grab touch-none select-none active:cursor-grabbing"
          >
            <ZipPull />
          </button>
        </div>
      </div>
    </section>
  );
}

/** the slider and its tab; the slider's mouth sits at the button's top edge */
function ZipPull() {
  return (
    <svg viewBox="0 0 96 190" className="block h-full w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="bm-zip-metal" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f1ede4" />
          <stop offset="0.45" stopColor="#a9a49a" />
          <stop offset="0.6" stopColor="#dcd7cc" />
          <stop offset="1" stopColor="#6d6962" />
        </linearGradient>
      </defs>
      <path d="M22 -14 Q48 -26 74 -14 L66 34 Q48 44 30 34 Z" fill="url(#bm-zip-metal)" stroke="#35322d" />
      <g className="bm-zip-tab">
        <path
          fillRule="evenodd"
          d="M36 12 h24 a6 6 0 0 1 6 6 l5 104 a16 16 0 0 1 -16 17 h-14 a16 16 0 0 1 -16 -17 l5 -104 a6 6 0 0 1 6 -6 Z M41 24 v22 h14 v-22 Z"
          fill="url(#bm-zip-metal)"
          stroke="#35322d"
        />
        <image href="/blacmelo-mark.svg" x="33" y="78" width="30" height="19" opacity="0.8" />
      </g>
      <path d="M42 2 h12 v26 a6 6 0 0 1 -12 0 Z" fill="#8f8a80" stroke="#35322d" />
    </svg>
  );
}

/* ---------------------------------------------------------- behind the zip */

function Inside({ pants }: { pants: Piece[] }) {
  const text = useSiteText();
  const [id, setId] = useState(pants[0].id);
  const [shot, setShot] = useState(0);
  const piece = pants.find((p) => p.id === id) ?? pants[0];
  const shots = piece.media!.slice(0, 5);
  const showing = Math.min(shot, shots.length - 1);

  return (
    <div data-zip-inside className="absolute inset-0 bg-ink">
      {/* the photograph: the top of the screen on phones, a tall centre panel on desktop */}
      <div className="absolute inset-x-0 top-0 h-[68svh] overflow-hidden md:left-1/2 md:right-auto md:h-full md:w-[min(75svh,46vw)] md:-translate-x-1/2">
        <div data-zip-photo className="absolute inset-0">
          {shots.map((s, i) => (
            <img
              key={`${piece.id}-${s.src}`}
              src={s.src}
              srcSet={s.srcSet}
              sizes="(min-width: 768px) 46vw, 100vw"
              alt={i === showing ? s.alt ?? piece.name : ""}
              aria-hidden={i !== showing}
              loading="lazy"
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-[var(--ease-luxe)] ${
                i === showing ? "opacity-100" : "opacity-0"
              }`}
            />
          ))}
        </div>
        {/* phones: the photograph fades into the panel below it */}
        <div
          aria-hidden
          className="absolute inset-0 md:hidden"
          style={{ background: "linear-gradient(to top, #080808 0%, rgba(8,8,8,0.7) 14%, rgba(8,8,8,0) 34%)" }}
        />
      </div>

      {/* the close-ups */}
      {shots.length > 1 && (
        <ul className="absolute right-[5vw] top-[14svh] z-10 flex flex-col gap-2 md:bottom-[8vh] md:left-[4vw] md:right-auto md:top-auto md:flex-row" aria-label={`Photos of ${piece.name}`}>
          {shots.map((s, i) => (
            <li key={s.src}>
              <button
                type="button"
                onClick={() => setShot(i)}
                onMouseEnter={() => setShot(i)}
                aria-label={s.alt ?? `Photo ${i + 1}`}
                aria-pressed={i === showing}
                className={`relative block h-[60px] w-[45px] overflow-hidden outline-offset-2 transition-opacity duration-300 md:h-[76px] md:w-[57px] ${
                  i === showing ? "outline outline-1 outline-bone" : "hover:opacity-80"
                }`}
              >
                <img src={s.src} srcSet={s.srcSet} sizes="57px" alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="absolute inset-x-[5vw] bottom-[4svh] flex flex-col gap-4 md:inset-x-[4vw] md:bottom-[8vh] md:top-[18vh] md:flex-row md:items-end md:justify-between md:gap-0">
        {/* left: the drop */}
        <div className="md:h-full md:w-[22vw]">
          <p className="mb-2 text-[11px] uppercase tracking-[0.18em] text-bone/70 md:mb-3">New drop</p>
          <h2 id={`${SECTION_ID}-title`} className="wordmark text-[10vw] md:text-[clamp(2.2rem,4.2vw,4.8rem)]">
            {text.collection_pants}
          </h2>
        </div>

        {/* right: the piece, its size, the bag */}
        <div className="md:w-[22vw]">
          {pants.length > 1 && (
            <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 md:mb-6 md:flex-col md:items-start" role="group" aria-label="Choose a style">
              {pants.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={p.id === piece.id}
                  onClick={() => {
                    setId(p.id);
                    setShot(0);
                  }}
                  className={`py-1 text-left text-[12px] transition-colors md:text-[13px] ${
                    p.id === piece.id ? "text-bone underline decoration-bone/60 underline-offset-4" : "text-bone/60 hover:text-bone"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-baseline justify-between gap-4 md:block">
            <button type="button" onClick={() => openProduct(piece.id)} className="piece-name text-left text-[5.8vw] hover:underline md:text-[clamp(1.6rem,2.4vw,2.7rem)]">
              {piece.name}
            </button>
            <p className="shrink-0 text-[13px] tabular-nums md:mt-3 md:text-[14px]">
              {piece.compareAt ? <s className="mr-2 text-bone/55">{formatPrice(piece.compareAt)}</s> : null}
              {formatPrice(piece.price)}
            </p>
          </div>
          <Sizes key={piece.id} piece={piece} />
          <button
            type="button"
            onClick={() => openCollection("pants")}
            className="mt-3 hidden border-b border-bone/40 pb-1 text-[12px] transition-colors hover:border-bone md:inline-block"
          >
            See all pants
          </button>
        </div>
      </div>
    </div>
  );
}

/** pick a waist size, and the pants go straight into the bag */
function Sizes({ piece }: { piece: Piece }) {
  const { add, stock } = useStore();
  if (piece.soldOut) return <p className="mt-4 border border-bone/30 py-3.5 text-center text-[13px] text-bone/70">Sold out</p>;
  return (
    <div className="mt-3 md:mt-6">
      <p className="mb-2 text-[12px] text-bone/75">Tap your size to add it to the bag</p>
      <div className="flex border border-bone/40" role="group" aria-label={`Choose a size for ${piece.name}`}>
        {piece.sizes.map((s) => {
          const ok = stock(piece.id, s).available;
          return (
            <button
              key={s}
              type="button"
              disabled={!ok}
              onClick={() => add(piece, s)}
              aria-label={ok ? `Add ${piece.name} in ${s} to the bag` : `${piece.name} in ${s}, sold out`}
              className="min-h-12 flex-1 border-l border-bone/25 text-[13px] tabular-nums transition-colors duration-300 first:border-l-0 hover:bg-bone hover:text-ink disabled:cursor-not-allowed disabled:text-bone/35 disabled:line-through disabled:hover:bg-transparent"
            >
              {s}
            </button>
          );
        })}
      </div>
    </div>
  );
}
