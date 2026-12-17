
import gsap from "gsap";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatPrice } from "~/blacmelo/data/products";
import { CATEGORIES, type Category, type Piece } from "~/blacmelo/data/catalogue";
import Gallery, { type GalleryShot } from "./Gallery";
import { useSmooth } from "../providers/SmoothScroll";
import { useStore } from "../providers/Store";
import Logo from "../art/Logo";
import { BagIcon, QtyStepper } from "../Nav";
import { markViewed, recentIds } from "~/blacmelo/recent";
import { COLLECTION_HASH, closeCollection, collectionFilter, openSignature, takePendingProduct, type CollectionFilter } from "./route";
import { handleFor } from "~/blacmelo/shopify";
import { useSiteText, type SiteText } from "~/lib/siteText";
import { productInfo, sizeChartFor, type InfoBlock, type Unit } from "~/blacmelo/productInfo";

type Sort = "featured" | "low" | "high";
const SORT_LABEL: Record<Sort, string> = { featured: "Featured", low: "Price, low to high", high: "Price, high to low" };
const NEXT_SORT: Record<Sort, Sort> = { featured: "low", low: "high", high: "featured" };

const KIND: Record<Category, string> = { tees: "T-shirt", hoodies: "Hoodie", pants: "Jeans", jackets: "Jacket" };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The collection: every piece on one page, by category.
 * A curtain of black rises over the homepage; inside, a quiet grid on ash.
 * Hover a piece to see its back (or the photograph) and add a size straight from the grid.
 */
/** the big heading at the top of the collection, by the category picked (Shopify admin: Site text) */
function titleFor(t: SiteText, f: CollectionFilter) {
  return { all: t.collection_all, tees: t.collection_tees, hoodies: t.collection_hoodies, pants: t.collection_pants, jackets: t.collection_jackets }[f];
}

/** The jacket is coming soon: it keeps its own room (the band and its page) but isn't sold from the grid. */
const SHOP_CATEGORIES = CATEGORIES.filter((c) => c.key !== "jackets");
/** pants and jackets are coming soon: their tabs show but can't be picked */
const shopFilter = (f: CollectionFilter): CollectionFilter => (f === "jackets" || f === "pants" ? "all" : f);

export default function Collection() {
  const [route, setRoute] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<CollectionFilter>("all");
  const [sort, setSort] = useState<Sort>("featured");
  const [large, setLarge] = useState(false);
  const [panel, setPanel] = useState<Piece | null>(null);
  // the product was opened straight from the homepage: closing it goes back there, not to the grid
  const [direct, setDirect] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const { stop, start } = useSmooth();
  const { count, setBagOpen, pieces: everything } = useStore();
  const text = useSiteText();
  const catalogue = useMemo(() => everything.filter((p) => p.category !== "jackets"), [everything]);
  const catalogueRef = useRef(catalogue);
  catalogueRef.current = catalogue;

  // follow the address, and the category asked for
  useEffect(() => {
    const sync = () => {
      const on = location.hash === COLLECTION_HASH;
      setRoute(on);
      if (on) {
        setMounted(true);
        setFilter(shopFilter(collectionFilter()));
      }
    };
    const onFilter = (e: Event) => setFilter(shopFilter((e as CustomEvent<CollectionFilter>).detail));
    const onProduct = () => {
      const id = takePendingProduct();
      if (!id) return;
      const h = handleFor(id);
      const piece = catalogueRef.current.find((p) => p.id === id) ?? catalogueRef.current.find((p) => handleFor(p.id) === h);
      if (!piece) return;
      setPanel(piece);
      setDirect(true);
    };
    window.addEventListener("bm:open-product", onProduct);
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    window.addEventListener("bm:collection-filter", onFilter);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
      window.removeEventListener("bm:collection-filter", onFilter);
      window.removeEventListener("bm:open-product", onProduct);
    };
  }, []);

  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // arrive: the curtain rises, then the type and the first row come up
  useEffect(() => {
    if (!mounted || !route || !root.current) return;
    stop();
    const el = root.current;
    el.scrollTop = 0;
    if (reduced()) {
      gsap.set(el, { clipPath: "inset(0% 0% 0% 0%)" });
      return;
    }
    const q = gsap.utils.selector(el);
    const tl = gsap.timeline();
    tl.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "expo.inOut" })
      .fromTo(q("[data-c-word]"), { yPercent: 105 }, { yPercent: 0, duration: 1.2, stagger: 0.06, ease: "expo.out" }, 0.55)
      .fromTo(q("[data-c-fade]"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.05, ease: "expo.out" }, 0.75);
    return () => {
      tl.kill();
    };
  }, [mounted, route, stop]);

  // leave: the curtain drops away
  useEffect(() => {
    if (route || !mounted || !root.current) return;
    setPanel(null);
    setDirect(false);
    const done = () => {
      setMounted(false);
      if (location.hash !== "#signature") start();
    };
    if (reduced()) return done();
    const tl = gsap.to(root.current, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.9, ease: "expo.inOut", onComplete: done });
    return () => {
      tl.kill();
    };
  }, [route, mounted, start]);

  // the cards rise in whenever the selection changes
  useEffect(() => {
    if (!mounted || !grid.current || reduced()) return;
    const cards = grid.current.querySelectorAll("[data-card]");
    const t = gsap.fromTo(cards, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.035, ease: "expo.out", delay: route ? 0.05 : 0 });
    return () => {
      t.kill();
    };
  }, [filter, sort, large, mounted, route]);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      if (!route || e.key !== "Escape") return;
      if (panel && !direct) setPanel(null);
      else closeCollection();
    },
    [route, panel, direct]
  );
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);

  const sorted = useCallback(
    (list: Piece[]) => (sort === "featured" ? list : [...list].sort((a, b) => (sort === "low" ? a.price - b.price : b.price - a.price))),
    [sort]
  );

  const groups = useMemo(
    () =>
      SHOP_CATEGORIES.filter((c) => filter === "all" || filter === c.key)
        // only categories with pieces on sale (pants are coming soon, so they don't show)
        .filter((c) => catalogue.some((p) => p.category === c.key))
        .map((c, i) => ({
        ...c,
        index: CATEGORIES.indexOf(c) + 1,
        first: i === 0,
        pieces: sorted(catalogue.filter((p) => p.category === c.key)),
      })),
    [filter, sorted, catalogue]
  );

  const counts = useMemo(() => {
    const m: Record<string, number> = { all: catalogue.length };
    for (const c of SHOP_CATEGORIES) m[c.key] = catalogue.filter((p) => p.category === c.key).length;
    return m;
  }, [catalogue]);

  const pick = (f: CollectionFilter) => {
    setFilter(f);
    // back to the top of the grid, not the top of the page
    const el = root.current;
    const g = grid.current;
    if (el && g) {
      const y = g.offsetTop - 120;
      if (el.scrollTop > y) el.scrollTo({ top: y, behavior: reduced() ? "auto" : "smooth" });
    }
  };

  if (!mounted) return null;

  const total = filter === "all" ? counts.all : counts[filter];

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="The collection"
      data-lenis-prevent
      className="fixed inset-0 z-[76] overflow-y-auto overflow-x-hidden bg-ink text-bone"
      style={{ clipPath: "inset(100% 0% 0% 0%)" }}
    >
      {/* top bar */}
      <header className="sticky top-0 z-20 grid h-16 grid-cols-[1fr_auto_1fr] items-center border-b border-bone/10 bg-ink/85 px-[5vw] backdrop-blur-md md:h-[72px] md:px-[4vw]">
        <button data-c-fade onClick={closeCollection} className="group flex w-fit items-center gap-3 text-[13px]" aria-label="Back to the homepage">
          <span className="block w-8 md:w-9">
            <Logo className="block w-full" />
          </span>
        </button>
        <p data-c-fade className="wordmark text-[13px] tracking-[-0.02em] md:text-[15px]">
          Blacm<span className="inline-block -scale-x-100">e</span>lo
        </p>
        <div data-c-fade className="flex items-center justify-end gap-6 text-[13px] md:gap-8">
          <button onClick={() => setBagOpen(true)} className="-m-2 p-2" aria-label={`Open bag, ${count} items`}>
            <BagIcon count={count} />
          </button>
          <button onClick={closeCollection} className="text-bone/60 transition-colors hover:text-bone">
            Close
          </button>
        </div>
      </header>

      {/* title */}
      <section className="px-[5vw] pb-10 pt-[11vh] md:px-[4vw] md:pb-14 md:pt-[13vh]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <h1 className="flex items-start">
            <span className="line-mask">
              <span data-c-word className="wordmark block text-[clamp(2.4rem,10.4vw,11.5rem)]">
                {titleFor(text, filter)}
              </span>
            </span>
            <span data-c-fade className="serif ml-2 mt-1 text-[clamp(1.1rem,2.2vw,2.2rem)] italic text-bone/70 md:ml-4">
              ({pad(total)})
            </span>
          </h1>
          <p data-c-fade className="max-w-[34ch] pb-1 text-[14px] leading-relaxed text-bone/60">
            Oversized, heavyweight, made in small numbers. Every piece is cut to sit loose and wear in, not out.
          </p>
        </div>
      </section>

      {/* filters */}
      <div className="sticky top-16 z-10 border-y border-bone/10 bg-ink/85 backdrop-blur-md md:top-[72px]">
        <div className="flex items-center justify-between gap-6 px-[5vw] md:px-[4vw]">
          <nav aria-label="Categories" className="no-scrollbar -mx-1 flex overflow-x-auto">
            {(["all", ...CATEGORIES.map((c) => c.key)] as CollectionFilter[]).map((f) => {
              const label = f === "all" ? "All" : CATEGORIES.find((c) => c.key === f)!.label;
              const n = counts[f];
              const on = filter === f;
              // pants and the jacket show in the bar but aren't open yet
              if (f === "pants" || f === "jackets") {
                return (
                  <span
                    key={f}
                    aria-disabled="true"
                    className="flex shrink-0 cursor-default select-none flex-col items-start justify-center px-1 py-2 pr-3.5 text-[13px] leading-tight md:pr-8 md:text-[14px]"
                  >
                    <span className="soon-glitter text-[9px] uppercase tracking-[0.14em] md:text-[10px]">Coming soon</span>
                    <span className="text-bone/30">{label}</span>
                  </span>
                );
              }
              return (
                <button
                  key={f}
                  onClick={() => pick(f)}
                  aria-pressed={on}
                  className={`group flex shrink-0 items-center gap-2 px-1 py-4 pr-3.5 text-[13px] transition-colors duration-300 md:pr-8 md:text-[14px] ${
                    on ? "text-bone" : "text-bone/45 hover:text-bone/80"
                  }`}
                >
                  {label}
                  <sup className="hidden text-[10px] tabular-nums text-bone/45 sm:inline">{n ? pad(n) : "Soon"}</sup>
                </button>
              );
            })}
          </nav>
          <div className="flex shrink-0 items-center gap-3 text-[13px] md:gap-8">
            <button onClick={() => setSort(NEXT_SORT[sort])} className="hidden text-bone/60 transition-colors hover:text-bone sm:block">
              Sort: <span className="text-bone">{SORT_LABEL[sort]}</span>
            </button>
            <div className="flex items-center gap-1" role="group" aria-label="Grid size">
              <GridIcon on={!large} cells={4} onClick={() => setLarge(false)} label="Small pieces" />
              <GridIcon on={large} cells={1} onClick={() => setLarge(true)} label="Large pieces" />
            </div>
          </div>
        </div>
      </div>

      {/* the grid */}
      <div ref={grid} className="pb-[12vh]">
        {groups.map((g) => (
          <section key={g.key} aria-label={g.plural}>
            {(filter === "all" || g.pieces.length === 0) && (
              <div className={`flex items-baseline justify-between px-[5vw] pb-5 md:px-[4vw] ${g.first ? "pt-10" : "pt-20 md:pt-28"}`}>
                <h2 className="flex items-baseline gap-4">
                  <span className="text-[12px] tabular-nums text-bone/40">{pad(g.index)}</span>
                  <span className="serif text-[clamp(1.8rem,3.2vw,3.2rem)] italic leading-none">{g.plural}</span>
                </h2>
                <span className="text-[12px] text-bone/45">{g.pieces.length ? `${g.pieces.length} pieces` : "Coming next"}</span>
              </div>
            )}
            {g.pieces.length > 0 ? (
              <ul
                className={`grid border-t border-bone/10 ${
                  large ? "grid-cols-1 md:grid-cols-2" : "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
                }`}
              >
                {g.pieces.map((p, i) => (
                  <Card key={p.id} piece={p} n={i + 1} large={large} onOpen={() => setPanel(p)} />
                ))}
              </ul>
            ) : (
              <ComingSoon />
            )}
          </section>
        ))}

        {/* the jacket keeps its own room */}
        {filter === "all" && <JacketBand />}

        <p className="mt-16 px-[5vw] text-center text-[12px] text-bone/45 md:px-[4vw]">
          Showing {total} {total === 1 ? "piece" : "pieces"} · Free size swaps
        </p>
      </div>

      {/* the product page: full screen, over the collection */}
      {panel && (
        <ProductPage
          key={panel.id}
          piece={panel}
          onClose={() => (direct ? closeCollection() : setPanel(null))}
          onOpen={setPanel}
        />
      )}
    </div>
  );
}

function GridIcon({ on, cells, onClick, label }: { on: boolean; cells: 1 | 4; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-pressed={on} aria-label={label} className={`grid size-8 place-items-center transition-opacity ${on ? "opacity-100" : "opacity-40 hover:opacity-80"}`}>
      <span className={`grid size-3.5 gap-[2px] ${cells === 4 ? "grid-cols-2" : "grid-cols-1"}`}>
        {Array.from({ length: cells }).map((_, i) => (
          <span key={i} className="bg-bone" />
        ))}
      </span>
    </button>
  );
}

/** One piece: ash ground, the cut-out centred; hover shows the back (or the photograph) and the sizes */
function Card({ piece, n, large, onOpen }: { piece: Piece; n: number; large: boolean; onOpen: () => void }) {
  const { add, stock } = useStore();
  // Shopify photos when the product has them: the first, and the second on hover
  const shop = piece.media?.length ? piece.media : null;
  const main = shop ? shop[0].src : piece.tight;
  const cover = shop ? true : piece.cover;
  const hover = shop ? (shop[1] ? { src: shop[1].src, kind: "photo" as const } : undefined) : piece.hover;
  const photo = hover?.kind === "photo";
  return (
    <li data-card className="group relative border-b border-r border-bone/10 bg-ink">
      <div className="relative aspect-[3/4] overflow-hidden bg-ash">
        <button onClick={onOpen} className="absolute inset-0 block h-full w-full" aria-label={`${piece.name}, ${formatPrice(piece.price)}. View details`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={main}
            srcSet={shop?.[0].srcSet}
            sizes={large ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"}
            alt=""
            loading="lazy"
            decoding="async"
            className={`absolute transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] ${
              cover
                ? "inset-0 h-full w-full object-cover"
                : `left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 object-contain ${large ? "w-[66%]" : "w-[78%]"} ${piece.category === "hoodies" ? "max-h-[78%]" : "max-h-[80%]"}`
            } ${hover?.kind === "zoom" ? "duration-[1200ms] md:group-hover:scale-[1.45]" : hover ? "md:group-hover:opacity-0" : "md:group-hover:scale-[1.04]"}`}
          />
          {hover && hover.kind !== "zoom" && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={hover.src}
              srcSet={shop?.[1]?.srcSet}
              sizes={large ? "(min-width: 768px) 50vw, 100vw" : "(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"}
              alt=""
              loading="lazy"
              className={`pointer-events-none absolute opacity-0 transition-[opacity,transform] duration-700 ease-[var(--ease-luxe)] md:group-hover:opacity-100 ${
                photo
                  ? "inset-0 h-full w-full scale-[1.06] object-cover md:group-hover:scale-100"
                  : `left-1/2 top-1/2 max-h-[80%] -translate-x-1/2 -translate-y-1/2 object-contain ${large ? "w-[66%]" : "w-[78%]"}`
              }`}
            />
          )}
        </button>

        <span className={`pointer-events-none absolute left-3 top-3 text-[11px] tabular-nums transition-colors duration-500 md:left-4 md:top-4 md:group-hover:text-bone/0 ${cover ? "text-bone/70" : "text-ink/60"}`}>
          {pad(n)}
        </span>
        {piece.soldOut && (
          <span className="pointer-events-none absolute right-3 top-3 bg-ink/80 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-bone md:right-4 md:top-4">
            Sold out
          </span>
        )}

        {/* quick add */}
        <div className={`absolute inset-x-0 bottom-0 hidden translate-y-full ${piece.soldOut ? "!hidden" : ""} transition-transform duration-500 ease-[var(--ease-luxe)] md:block md:group-hover:translate-y-0 md:group-focus-within:translate-y-0`}>
          <div className="flex items-stretch bg-ink/90 text-[12px] text-bone backdrop-blur-sm">
            <span className="flex items-center px-4 text-bone/55">Add</span>
            {piece.sizes.map((s) => {
              const { available } = stock(piece.id, s);
              return (
                <button
                  key={s}
                  onClick={() => add(piece, s)}
                  disabled={!available}
                  className="flex-1 py-3.5 transition-colors duration-300 hover:bg-wine disabled:cursor-not-allowed disabled:text-bone/30 disabled:line-through disabled:hover:bg-transparent"
                  aria-label={available ? `Add ${piece.name} in ${s} to bag` : `${piece.name} in ${s}, sold out`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="px-3 pb-6 pt-3.5 md:px-4 md:pb-7 md:pt-4">
        <button onClick={onOpen} className="flex w-full items-start justify-between gap-3 text-left">
          <span className="min-w-0">
            <span className="block truncate text-[13px] md:text-[14px]">{piece.name}</span>
            <span className="mt-1 block truncate text-[12px] text-bone/50">{piece.note}</span>
          </span>
          <span className="shrink-0 text-right text-[13px] tabular-nums md:text-[14px]">
            {piece.compareAt ? <s className="mr-2 text-bone/40">{formatPrice(piece.compareAt)}</s> : null}
            {formatPrice(piece.price)}
          </span>
        </button>
        <button
          onClick={onOpen}
          className="mt-3 border-b border-bone/40 pb-0.5 text-[11px] uppercase tracking-[0.18em] text-bone/85 transition-colors duration-300 hover:border-bone hover:text-bone"
        >
          {piece.soldOut ? "Sold out" : "Buy now"}
        </button>
      </div>
    </li>
  );
}

function ComingSoon() {
  const [state, setState] = useState<"idle" | "error" | "done">("idle");
  const [email, setEmail] = useState("");
  return (
    <div className="mx-[5vw] grid overflow-hidden border border-bone/10 md:mx-[4vw] md:grid-cols-2">
      <div className="relative flex min-h-[38svh] items-center justify-center bg-charcoal md:min-h-[46vh]">
        <span aria-hidden className="wordmark select-none text-[clamp(4rem,14vw,11rem)] text-transparent [-webkit-text-stroke:1px_rgb(234_231_226/0.22)]">
          Pants
        </span>
        <span className="absolute left-4 top-4 text-[11px] uppercase tracking-[0.2em] text-bone/45">In the works</span>
      </div>
      <div className="flex flex-col justify-center gap-5 p-6 md:p-12">
        <h3 className="serif text-[clamp(1.8rem,3vw,2.8rem)] italic leading-[1.05]">The pants are coming.</h3>
        <p className="max-w-[40ch] text-[14px] leading-relaxed text-bone/60">
          Cut wide to sit under the oversized tees and hoodies. Leave your email and you&apos;ll see them before anyone else.
        </p>
        {state === "done" ? (
          <p role="status" className="flex items-center gap-3 text-[14px]">
            You&apos;re on the list.
          </p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setState("error");
              setState("done");
            }}
            className="flex max-w-md border-b border-bone/30 focus-within:border-bone"
          >
            <label htmlFor="pants-email" className="sr-only">
              Email
            </label>
            <input
              id="pants-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setState("idle");
              }}
              placeholder="Your email"
              className="flex-1 bg-transparent py-3 text-[14px] outline-none placeholder:text-bone/35"
            />
            <button type="submit" className="py-3 pl-4 text-[13px] text-bone/80 hover:text-bone">
              Notify me
            </button>
          </form>
        )}
        <p role="alert" className={`text-[12px] text-bone/60 ${state === "error" ? "" : "invisible"}`}>
          Enter a valid email address.
        </p>
      </div>
    </div>
  );
}

function JacketBand() {
  return (
    <section aria-label="The Signature Jacket" className="mt-20 md:mt-28">
      <button
        onClick={() => openSignature()}
        className="group relative grid w-full overflow-hidden border-y border-bone/10 text-left md:grid-cols-[1.1fr_1fr]"
      >
        <div className="flex flex-col justify-between gap-10 px-[5vw] py-10 md:px-[4vw] md:py-14">
          <p className="text-[12px] uppercase tracking-[0.2em] text-bone/50">No. 03 · Its own room</p>
          <div>
            <h2 className="serif text-[clamp(2.2rem,5vw,5rem)] italic leading-[0.95]">The Signature Jacket</h2>
            <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-bone/60">Goat suede, finished by hand. Made to order, 50 pieces.</p>
          </div>
          <span className="flex items-center gap-3 text-[13px]">
            <span className="h-px w-8 bg-bone transition-all duration-700 ease-[var(--ease-luxe)] group-hover:w-16" />
            Step inside
          </span>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden bg-[#21405a] md:aspect-auto md:min-h-[52vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/jacket/photo-front-900.webp"
            alt="The Signature Jacket"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-[var(--ease-luxe)] group-hover:scale-[1.04]"
          />
        </div>
      </button>
    </section>
  );
}

/**
 * The product page: opens over the collection, full screen. Pictures on the left (the lookbook first),
 * the piece on the right: name, price, size, then Add to bag.
 */
function ProductPage({ piece, onClose, onOpen }: { piece: Piece; onClose: () => void; onOpen: (p: Piece) => void }) {
  const { add, setBagOpen, count, stock, inBag, pieces } = useStore();
  const priceLabel = useSiteText().price_label;
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [error, setError] = useState(false);
  const [recent, setRecent] = useState<Piece[]>([]);
  const [guide, setGuide] = useState(false);

  // remember this piece; show the others seen before it
  useEffect(() => {
    const seen = recentIds()
      .filter((id) => id !== piece.id)
      .map((id) => pieces.find((p) => p.id === id))
      .filter((p): p is Piece => !!p && p.category !== "jackets")
      .slice(0, 8);
    setRecent(seen);
    markViewed(piece.id);
  }, [piece.id, pieces]);

  // every photo of the product in Shopify; the designer's pictures only if Shopify has none
  const views: GalleryShot[] = piece.media?.length
    ? piece.media.map((g) => ({ src: g.src, srcSet: g.srcSet, photo: true, alt: g.alt }))
    : piece.gallery
      ? piece.gallery.map((g) => ({ src: g.src, srcSet: g.srcSet, photo: !g.cutout }))
      : [
          { src: piece.tight, photo: !!piece.cover },
          ...(piece.hover && piece.hover.kind !== "zoom" ? [{ src: piece.hover.src, photo: piece.hover.kind === "photo" }] : []),
        ];
  const chosen = size ? stock(piece.id, size) : null;
  const soldOut = !!piece.soldOut;
  // how many more of the chosen size can go in the bag (null = unknown, no cap)
  const left = chosen?.max != null && chosen.variantId ? Math.max(0, chosen.max - inBag(chosen.variantId)) : null;
  const atMax = left !== null && qty >= left;

  const buy = () => {
    if (soldOut) return;
    if (!size) return setError(true);
    if (!chosen?.available || left === 0) return;
    add(piece, size, left !== null ? Math.min(qty, left) : qty);
    setQty(1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={piece.name}
      data-product-page
      data-lenis-prevent
      className="animate-in fade-in slide-in-from-bottom-3 fixed inset-0 z-30 overflow-y-auto bg-ink text-bone duration-500"
    >
      {/* top */}
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-bone/10 bg-ink/85 px-[5vw] backdrop-blur-md md:h-[72px] md:px-[4vw]">
        <button onClick={onClose} className="group flex items-center gap-3 text-[12px] uppercase tracking-[0.16em] text-bone/70 hover:text-bone">
          <span aria-hidden className="transition-transform duration-500 group-hover:-translate-x-1">←</span>
          Back
        </button>
        <button onClick={() => { onClose(); closeCollection(); }} className="block w-8 md:w-9" aria-label="BLACMELO home">
          <Logo className="block w-full" />
        </button>
        <button onClick={() => setBagOpen(true)} className="-m-2 p-2" aria-label={`Open bag, ${count} items`}>
          <BagIcon count={count} />
        </button>
      </header>

      <div className="md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* pictures: swipe on phones; thumbnails, arrows and full screen on desktop */}
        <Gallery key={piece.id} shots={views} name={piece.name} />

        {/* the piece */}
        <div className="px-[5vw] pb-16 pt-8 md:px-[3.5vw] md:pt-12">
          <div className="md:sticky md:top-[calc(72px+3rem)]">
            <p className="text-[11px] uppercase tracking-[0.2em] text-bone/45">{KIND[piece.category]}</p>
            <h1 className="serif mt-3 text-[clamp(2.4rem,4vw,3.8rem)] italic leading-[0.95]">{piece.name}</h1>
            <p className="mt-4 text-[18px] tabular-nums">
              {piece.compareAt ? <s className="mr-3 text-bone/40">{formatPrice(piece.compareAt)}</s> : null}
              {formatPrice(piece.price)}
            </p>
            {soldOut ? (
              <p className="mt-1 text-[12px] text-bone/45">Sold out</p>
            ) : priceLabel ? (
              <p className="mt-1 text-[13px] font-bold uppercase tracking-[0.08em] text-[#ff3b30]">{priceLabel}</p>
            ) : null}

            <Description key={piece.id} text={piece.description} />
            {(piece.colour || piece.details.length > 0) && (
              <p className="mt-3 text-[12px] text-bone/50">{[piece.colour, ...piece.details].filter(Boolean).join(" · ")}</p>
            )}

            <div className="mt-8 flex items-baseline justify-between text-[12px] uppercase tracking-[0.16em]">
              <span className="text-bone/60">Size</span>
              <button
                type="button"
                onClick={() => setGuide((g) => !g)}
                aria-expanded={guide}
                className="normal-case tracking-normal text-bone/60 underline decoration-bone/30 underline-offset-4 hover:text-bone"
              >
                {guide ? "Hide size guide" : "Size guide"}
              </button>
            </div>
            {guide && <SizeGuide piece={piece} />}
            <div
              className="mt-3 grid border-l border-t border-bone/20"
              style={{ gridTemplateColumns: `repeat(${piece.sizes.length}, minmax(0, 1fr))` }}
              role="group"
              aria-label="Size"
            >
              {piece.sizes.map((s) => {
                const { available } = stock(piece.id, s);
                return (
                  <button
                    key={s}
                    aria-pressed={size === s}
                    disabled={!available}
                    aria-label={available ? `Size ${s}` : `Size ${s}, sold out`}
                    onClick={() => {
                      setSize(s);
                      setQty(1);
                      setError(false);
                    }}
                    className={`border-b border-r border-bone/20 py-3.5 text-[13px] transition-colors duration-300 disabled:cursor-not-allowed disabled:text-bone/25 disabled:line-through ${
                      size === s ? "bg-bone text-ink" : "hover:bg-bone/10 disabled:hover:bg-transparent"
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
            <p role="alert" className={`mt-2 text-[12px] ${error ? "text-bone/70" : chosen?.low ? "text-[#e0a46a]" : "invisible"}`}>
              {error ? "Choose a size first." : chosen?.low ? `Only ${chosen.low} left in ${size}` : "\u00a0"}
            </p>

            {!soldOut && (
              <div className="mb-4">
                <div className="flex items-center gap-4">
                  <span className="text-[12px] uppercase tracking-[0.16em] text-bone/60">Quantity</span>
                  <QtyStepper
                    value={qty}
                    min={1}
                    label={piece.name}
                    atMax={atMax}
                    onChange={(n) => setQty(Math.max(1, left !== null ? Math.min(n, Math.max(1, left)) : n))}
                  />
                </div>
                {/* the real stock number, under the control, once they reach it */}
                {size && chosen?.max != null && (left === 0 || atMax) ? (
                  <p role="status" className="mt-2 text-[12px] text-[#e0a46a]">
                    {left === 0
                      ? `Maximum stock reached: only ${chosen.max} in stock, and all ${chosen.max} are in your bag`
                      : chosen.max - left > 0
                        ? `Maximum stock reached: only ${chosen.max} in stock (${chosen.max - left} already in your bag)`
                        : `Maximum stock reached: only ${chosen.max} in stock`}
                  </p>
                ) : null}
              </div>
            )}

            <div className="mt-3 grid gap-2">
              {soldOut ? (
                <button disabled className="cursor-not-allowed border border-bone/20 py-4 text-[12px] uppercase tracking-[0.18em] text-bone/45">
                  Sold out
                </button>
              ) : (
                <button
                  onClick={() => buy()}
                  className="bg-wine-dark py-4 text-[12px] uppercase tracking-[0.18em] text-bone transition-colors duration-500 hover:bg-wine"
                >
                  Add to bag
                </button>
              )}
            </div>

            <InfoRows key={piece.id} piece={piece} />
          </div>
        </div>
      </div>

      {recent.length > 0 && <Row title="Recently viewed" pieces={recent} onOpen={onOpen} />}

    </div>
  );
}

/** Product Details, Fit, Fabric Care, Shipping & Returns: a two-column grid of rows that open in place */
function InfoRows({ piece }: { piece: Piece }) {
  const info = piece.info ?? productInfo({}, piece.category, piece.description);
  const rows = [
    { key: "details", title: "Product details", blocks: info.details },
    { key: "fit", title: "Fit", blocks: info.fit },
    { key: "care", title: "Fabric care", blocks: info.care },
    { key: "shipping", title: "Shipping & returns", blocks: info.shipping },
  ].filter((r) => r.blocks.length > 0);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="mt-8 grid items-start gap-x-8 sm:grid-cols-2">
      {rows.map((r) => {
        const isOpen = open === r.key;
        const id = `info-${r.key}`;
        return (
          <div key={r.key} className="border-b border-bone/15 first:border-t sm:[&:nth-child(2)]:border-t">
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : r.key)}
                className="flex w-full items-center gap-4 py-5 text-left text-[12px] font-medium uppercase tracking-[0.16em] text-bone/85 hover:text-bone"
              >
                <span aria-hidden className={`relative block size-3 shrink-0 transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}>
                  <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-current" />
                  <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-current" />
                </span>
                {r.title}
              </button>
            </h3>
            {isOpen && (
              <div id={id} className="pb-5 pl-7 text-[13px] leading-relaxed text-bone/65">
                <Blocks blocks={r.blocks} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Blocks({ blocks }: { blocks: InfoBlock[] }) {
  return (
    <div className="space-y-3">
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>{b.text}</p>
        ) : (
          <ul key={i} className="list-disc space-y-1 pl-4 marker:text-bone/35">
            {b.items.map((item, j) => (
              <li key={j}>{item}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

/** The size chart for this kind of piece, in cm or inches */
function SizeGuide({ piece }: { piece: Piece }) {
  const chart = sizeChartFor(piece.category);
  const [unit, setUnit] = useState<Unit>("cm");
  const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  return (
    <div className="mt-3 border border-bone/15 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[11px] uppercase tracking-[0.16em] text-bone/60">{chart.title} · size chart</p>
        <div className="flex text-[11px] uppercase tracking-[0.12em]" role="group" aria-label="Units">
          {(["cm", "in"] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => setUnit(u)}
              className={`px-2 py-1 ${unit === u ? "bg-bone text-ink" : "text-bone/60 hover:text-bone"}`}
            >
              {u === "cm" ? "CM" : "Inch"}
            </button>
          ))}
        </div>
      </div>
      <div className="no-scrollbar mt-3 overflow-x-auto">
        <table className="w-full min-w-max text-left text-[12px] tabular-nums">
          <thead>
            <tr className="border-b border-bone/15 text-bone/50">
              <th className="py-2 pr-4 font-normal">Size</th>
              {chart.columns.map((c) => (
                <th key={c} className="py-2 pr-4 font-normal">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((r) => (
              <tr key={r.size} className={`border-b border-bone/10 ${piece.sizes.includes(r.size) ? "text-bone/85" : "text-bone/40"}`}>
                <td className="py-2 pr-4">{r.size}</td>
                {(unit === "in" && r.in ? r.in : r.cm).map((v, i) => (
                  <td key={i} className="py-2 pr-4">{fmt(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {chart.note && <p className="mt-3 text-[11px] text-bone/45">{chart.note}</p>}
    </div>
  );
}

/** A row of pieces under the product: swipe on phones, a grid of four on desktop */
function Row({ title, pieces, onOpen }: { title: string; pieces: Piece[]; onOpen: (p: Piece) => void }) {
  return (
    <section aria-label={title} className="border-t border-bone/10 px-[5vw] py-12 md:px-[4vw] md:py-16">
      <h2 className="serif text-[clamp(1.6rem,2.6vw,2.6rem)] italic leading-none">{title}</h2>
      <ul className="no-scrollbar -mx-[5vw] mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto px-[5vw] md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0">
        {pieces.map((p) => {
          const img = p.media?.[0];
          return (
            <li key={p.id} className="w-[44vw] shrink-0 snap-start md:w-auto">
              <button onClick={() => onOpen(p)} className="group block w-full text-left">
                <span className="relative block aspect-[3/4] overflow-hidden bg-ash">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img?.src ?? p.tight}
                    srcSet={img?.srcSet}
                    sizes="(min-width: 768px) 22vw, 44vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`absolute inset-0 h-full w-full transition-transform duration-700 ease-[var(--ease-luxe)] group-hover:scale-[1.04] ${
                      img || p.cover ? "object-cover" : "m-auto max-h-[80%] w-[78%] object-contain"
                    }`}
                  />
                  {p.soldOut && (
                    <span className="absolute right-2 top-2 bg-ink/80 px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-bone">Sold out</span>
                  )}
                </span>
                <span className="mt-3 flex items-start justify-between gap-3 text-[13px]">
                  <span className="truncate">{p.name}</span>
                  <span className="shrink-0 tabular-nums text-bone/70">{formatPrice(p.price)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The product description, cut to three lines with a "Read more" to open the rest */
function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [clipped, setClipped] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    const check = () => setClipped(el.scrollHeight > el.clientHeight + 1);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [text, open]);
  if (!text) return null;
  return (
    <div className="mt-8 max-w-[44ch]">
      <p ref={ref} className={`text-[14px] leading-relaxed text-bone/70 ${open ? "" : "line-clamp-3"}`}>
        {text}
      </p>
      {(clipped || open) && (
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-2 border-b border-bone/30 pb-0.5 text-[11px] uppercase tracking-[0.18em] text-bone/70 transition-colors hover:border-bone hover:text-bone"
        >
          {open ? "Read less" : "Read more"}
        </button>
      )}
    </div>
  );
}
