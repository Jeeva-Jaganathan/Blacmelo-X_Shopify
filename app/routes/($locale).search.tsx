import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { MetaFunction } from "react-router";
import { useStore } from "~/blacmelo/components/providers/Store";
import { openProduct } from "~/blacmelo/components/collection/route";
import { CATEGORIES } from "~/blacmelo/data/catalogue";
import { formatPrice } from "~/blacmelo/data/products";

export const meta: MetaFunction = () => [{ title: "BLACMELO | Search" }];

/**
 * Search, in the new design: looks through everything on sale (the same pieces as the collection)
 * and opens a result in the collection's product view.
 */
export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const { pieces } = useStore();

  const term = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return pieces;
    return pieces.filter((p) => {
      const cat = CATEGORIES.find((c) => c.key === p.category);
      return [p.name, p.colour, p.description, p.note, cat?.label, cat?.plural]
        .filter(Boolean)
        .some((s) => String(s).toLowerCase().includes(term));
    });
  }, [pieces, term]);

  const update = (v: string) => {
    setQ(v);
    setParams(v.trim() ? { q: v.trim() } : {}, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="px-[5vw] pb-[12vh] pt-36 md:px-[4vw] md:pt-44">
      <p className="text-[11px] uppercase tracking-[0.2em] text-bone/45">Search</p>
      <h1 className="serif mt-4 text-[clamp(2.6rem,6vw,5.6rem)] italic leading-[0.95]">Find your piece</h1>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-10 max-w-2xl">
        <label htmlFor="search-q" className="sr-only">
          Search products
        </label>
        <div className="flex border-b border-bone/30 transition-colors focus-within:border-bone">
          <input
            id="search-q"
            type="search"
            value={q}
            onChange={(e) => update(e.target.value)}
            placeholder="Hoodie, black, jacket…"
            autoComplete="off"
            autoFocus
            className="flex-1 bg-transparent py-3 text-[18px] outline-none placeholder:text-bone/30"
          />
          {q && (
            <button type="button" onClick={() => update("")} className="pl-4 text-[13px] text-bone/60 hover:text-bone">
              Clear
            </button>
          )}
        </div>
      </form>

      <p className="mt-8 text-[13px] text-bone/50" aria-live="polite">
        {term ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${q.trim()}”` : `${results.length} pieces`}
      </p>

      {results.length === 0 ? (
        <div className="mt-16">
          <p className="serif text-3xl italic">Nothing matches that yet.</p>
          <button onClick={() => update("")} className="mt-6 border-b border-bone/40 pb-1 text-[13px] hover:border-bone">
            See every piece
          </button>
        </div>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-x-4 xl:grid-cols-4">
          {results.map((p) => {
            const img = p.media?.[0];
            return (
              <li key={p.id}>
                <button onClick={() => openProduct(p.id)} className="group block w-full text-left">
                  <span className="relative block aspect-[3/4] overflow-hidden bg-ash">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img?.src ?? p.tight}
                      srcSet={img?.srcSet}
                      sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                      alt=""
                      loading="lazy"
                      className={`absolute inset-0 h-full w-full transition-transform duration-[1.2s] ease-[var(--ease-luxe)] group-hover:scale-[1.04] ${
                        img || p.cover ? "object-cover" : "object-contain p-[8%]"
                      }`}
                    />
                    {p.soldOut && (
                      <span className="absolute left-3 top-3 bg-ink/80 px-2 py-1 text-[10px] uppercase tracking-[0.16em]">Sold out</span>
                    )}
                  </span>
                  <span className="mt-3 flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="piece-name text-[15px]">{p.name}</span>
                    <span className="tabular-nums text-bone/70">{formatPrice(p.price)}</span>
                  </span>
                  {p.colour && <span className="mt-1 block text-[12px] text-bone/45">{p.colour}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
