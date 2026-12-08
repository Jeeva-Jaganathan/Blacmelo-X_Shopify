
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { pieceById, type Piece, type Shot } from "~/blacmelo/data/catalogue";
import { handleFor } from "~/blacmelo/shopify";
import { formatPrice } from "~/blacmelo/data/products";
import { useStore } from "../providers/Store";
import { openCollection, type CollectionFilter, openProduct, COLLECTION_HASH } from "../collection/route";

if (typeof window !== "undefined") gsap.registerPlugin(useGSAP, ScrollTrigger);

export type DropTile = { key: string; /** the piece in the catalogue that "Buy now" adds */ id: string; label: string; alt: string; src: string; srcSet: string };

const tee = (key: string) => ({ src: `/campaign/drop-${key}-700.webp`, srcSet: `/campaign/drop-${key}-700.webp 700w, /campaign/drop-${key}-1200.webp 1200w` });

/** The four tee close-ups, as tall tiles */
export const TEE_TILES: DropTile[] = [
  { ...tee("afterlife"), key: "afterlife", id: "afterlife", label: "Afterlife", alt: "Close-up of the back of the burnt-orange Afterlife tee: the AFTERLIFE lettering above a horse-head print in blue, black and red." },
  { ...tee("roses"), key: "roses", id: "wild-and-free", label: "Wild & Free", alt: "Close-up of a washed green tee with grey roses embossed across the back." },
  { ...tee("dragon"), key: "dragon", id: "fury-wings", label: "Fury Wings", alt: "Close-up of a black tee with a white embroidered dragon coiling through the BLACMELO wordmark." },
  { ...tee("butterfly"), key: "butterfly", id: "vision", label: "Vision", alt: "Close-up of a burgundy tee with an embroidered butterfly over a tonal BM monogram." },
];


/** What one tile shows: the piece, its photo, and the photo it fades to on hover */
type Tile = { key: string; piece: Piece; main: Shot; hover?: Shot; alt: string };

/**
 * The tiles, in order. With `handles` (the products of the section's Shopify collection), those
 * products; otherwise the built-in picks. Photos are the product's Shopify photos, the same as the
 * collection: the first, and the second on hover. The designer close-up is only a fallback for a
 * product with no photos in Shopify.
 */
function buildTiles(pieces: Piece[], handles: string[] | undefined, fallback: DropTile[]): Tile[] {
  const art = (id: string) => fallback.find((t) => t.id === id);
  const fromHandles = (handles ?? [])
    .map((h) => pieces.find((p) => handleFor(p.id) === h))
    .filter((p): p is Piece => !!p);
  const chosen = fromHandles.length
    ? fromHandles
    : fallback.map((t) => pieces.find((p) => p.id === t.id) ?? pieceById(t.id)).filter((p): p is Piece => !!p);
  return chosen.flatMap((piece) => {
    const a = art(piece.id);
    const shop = piece.media?.length ? piece.media : null;
    const main: Shot | undefined = shop ? shop[0] : a ? { src: a.src, srcSet: a.srcSet } : piece.tight ? { src: piece.tight } : undefined;
    if (!main) return [];
    return [{ key: piece.id, piece, main, hover: shop?.[1], alt: main.alt ?? a?.alt ?? piece.name }];
  });
}

/**
 * Page two: the latest drop as four tall close-ups. Motion is a single soft rise as they come into view.
 */
export default function Drop({
  id = "drop",
  eyebrow,
  title = "Founder's Collection",
  tiles = TEE_TILES,
  handles,
  target = "collection",
  filter = "tees",
}: {
  /** which part of the collection the tiles and "Discover more" open */
  filter?: CollectionFilter;
  /** where the tiles lead: the 3D collection page, or down to the rail */
  target?: "collection" | "rail";
  id?: string;
  eyebrow?: string;
  title?: string;
  /** built-in picks and fallback art, used when the Shopify collection is empty */
  tiles?: DropTile[];
  /** product handles from the section's Shopify collection, in order */
  handles?: string[];
}) {
  const root = useRef<HTMLElement>(null);
  const { pieces } = useStore();
  const shown = buildTiles(pieces, handles, tiles);

  // the sliding row: which ends it can still move towards, and one card's step per arrow press
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: false, end: true });
  const measure = useCallback(() => {
    const t = track.current;
    if (!t) return;
    const start = t.scrollLeft > 4;
    const end = t.scrollLeft + t.clientWidth < t.scrollWidth - 4;
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure, shown.length]);
  const slide = (dir: number) => {
    const t = track.current;
    const card = t?.querySelector<HTMLElement>("[data-slide]");
    if (!t || !card) return;
    t.scrollBy({ left: dir * (card.offsetWidth + 2), behavior: "smooth" });
  };
  const href = target === "rail" ? "#rail" : "#collection";
  const open = (e: React.MouseEvent) => {
    e.preventDefault();
    if (target === "rail") document.getElementById("rail")?.scrollIntoView({ behavior: "smooth" });
    else openCollection(filter);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set("[data-rise]", { autoAlpha: 0, y: 28 });
        ScrollTrigger.batch(gsap.utils.toArray<HTMLElement>("[data-rise]", root.current), {
          start: "top 90%",
          once: true,
          onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08, ease: "expo.out" }),
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} id={id} className="bg-bone text-ink" aria-labelledby={`${id}-title`}>
      {/* Section head */}
      <div className="flex flex-col items-start gap-5 px-[5vw] md:flex-row md:items-end md:justify-between md:gap-4 pb-6 pt-[12svh] md:px-[4vw] md:pb-8 md:pt-[14vh]">
        <div data-rise>
          {eyebrow && <p className="mb-3 text-[11px] uppercase tracking-[0.18em] text-ink/55">{eyebrow}</p>}
          <h2 id={`${id}-title`} className="wordmark text-[10vw] md:text-[clamp(3rem,6vw,6.5rem)]">
            {title}
          </h2>
        </div>
        <a
          data-rise
          href={href}
          onClick={open}
          className="mb-1 whitespace-nowrap border-b border-wine-dark/50 pb-1 text-[11px] uppercase tracking-[0.18em] text-wine-dark transition-colors hover:border-wine-dark md:text-[12px]"
        >
          Discover more
        </a>
      </div>

      {/* The close-ups, as a sliding row: swipe on phones, arrows (or trackpad) on desktop */}
      <div className="relative">
      <ul
        ref={track}
        onScroll={measure}
        className="no-scrollbar flex snap-x snap-mandatory gap-[2px] overflow-x-auto overscroll-x-contain pb-[2px]"
      >
        {shown.map(({ key, piece, main, hover, alt }) => (
          <li key={key} data-rise data-slide className="flex w-[78vw] shrink-0 snap-start flex-col bg-bone sm:w-[46vw] md:w-[31vw] xl:w-[27vw]">
            <a
              href={COLLECTION_HASH}
              onClick={(e) => {
                e.preventDefault();
                openProduct(piece.id);
              }}
              className="group relative block aspect-[3/4] overflow-hidden bg-ink"
              aria-label={`${piece.name}, view the product`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={main.src}
                srcSet={main.srcSet}
                sizes="(min-width: 768px) 25vw, 50vw"
                alt={alt}
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] ease-[var(--ease-luxe)] ${
                  hover ? "duration-700 md:group-hover:opacity-0" : "duration-[1400ms] group-hover:scale-[1.05]"
                }`}
              />
              {hover && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={hover.src}
                  srcSet={hover.srcSet}
                  sizes="(min-width: 768px) 25vw, 50vw"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover opacity-0 transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] md:group-hover:scale-100 md:group-hover:opacity-100"
                />
              )}
            </a>
            <div className="flex flex-1 flex-col gap-3 px-3 pb-4 pt-3 md:px-4 md:pb-5 md:pt-4">
              <p className="flex items-baseline justify-between gap-2">
                <button onClick={() => openProduct(piece.id)} className="piece-name text-left text-[4.4vw] text-wine-dark hover:underline md:text-[clamp(1.25rem,1.7vw,1.9rem)]">
                  {piece.name}
                </button>
                <span className="shrink-0 text-right text-[12px] tabular-nums text-wine-dark md:text-[13px]">
                  {piece.compareAt ? <s className="mr-1.5 text-wine-dark/45">{formatPrice(piece.compareAt)}</s> : null}
                  {formatPrice(piece.price)}
                </span>
              </p>
              <BuyNow piece={piece} />
            </div>
          </li>
        ))}
      </ul>
      {/* arrows: desktop only, shown when there is more to slide to */}
      {[-1, 1].map((dir) => {
        const can = dir < 0 ? edges.start : edges.end;
        return (
          <button
            key={dir}
            onClick={() => slide(dir)}
            disabled={!can}
            aria-label={dir < 0 ? "Previous products" : "Next products"}
            className={`absolute top-[calc((31vw*4/3)/2)] z-10 hidden size-12 -translate-y-1/2 place-items-center bg-bone/90 text-wine-dark shadow-sm backdrop-blur transition-opacity duration-300 hover:bg-bone md:grid xl:top-[calc((27vw*4/3)/2)] ${
              dir < 0 ? "left-4" : "right-4"
            } ${can ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <span aria-hidden className="text-[18px]">{dir < 0 ? "←" : "→"}</span>
          </button>
        );
      })}
      </div>

    </section>
  );
}

/** Buy now: pick a size right on the tile, and the piece goes straight into the bag */
function BuyNow({ piece }: { piece: Piece }) {
  const { add, setBagOpen, stock } = useStore();
  const [picking, setPicking] = useState(false);
  if (piece.soldOut)
    return (
      <button disabled className="mt-auto w-full cursor-not-allowed border border-wine-dark/30 py-3 text-[11px] uppercase tracking-[0.18em] text-wine-dark/50 md:py-3.5 md:text-[12px]">
        Sold out
      </button>
    );
  if (!picking)
    return (
      <button
        onClick={() => setPicking(true)}
        className="mt-auto w-full bg-wine-dark py-3 text-[11px] uppercase tracking-[0.18em] text-bone transition-colors duration-500 hover:bg-wine md:py-3.5 md:text-[12px]"
      >
        Buy now
      </button>
    );
  return (
    <div className="mt-auto flex border border-wine-dark/40 text-wine-dark" role="group" aria-label={`Choose a size for ${piece.name}`}>
      {piece.sizes.map((s) => {
        const ok = stock(piece.id, s).available;
        return (
          <button
            key={s}
            disabled={!ok}
            onClick={() => {
              add(piece, s);
              setPicking(false);
              setBagOpen(true);
            }}
            className="flex-1 py-3 text-[11px] transition-colors duration-300 hover:bg-wine-dark hover:text-bone disabled:cursor-not-allowed disabled:text-wine-dark/30 disabled:line-through disabled:hover:bg-transparent md:py-3.5 md:text-[12px]"
            aria-label={ok ? `Buy ${piece.name} in ${s}` : `${piece.name} in ${s}, sold out`}
          >
            {s}
          </button>
        );
      })}
      <button onClick={() => setPicking(false)} className="border-l border-wine-dark/40 px-3 text-[12px]" aria-label="Cancel">
        ×
      </button>
    </div>
  );
}
