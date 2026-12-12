/**
 * Bridges the designer's catalogue (copy, art direction, homepage art) to real Shopify products.
 * Shopify is the source of truth for: which products are on sale, titles, descriptions, prices,
 * sizes, variant ids, stock and product photos. The designer data only supplies the homepage art
 * (cut-outs, campaign shots) and a fallback when a product has no photos in Shopify.
 */
import { catalogue, type Category, type Piece, type Shot } from "./data/catalogue";
import { products } from "./data/products";

/** Drops the "LAUNCH OFFER: 15% OFF for 48 hours only." sentence some Shopify descriptions start with. */
function cleanDescription(text: string) {
  return text.replace(/^\s*launch offer\b[^.!]*[.!]\s*/i, "");
}
import { productInfo } from "./productInfo";

/** catalogue piece id -> Shopify product handle */
export const HANDLES: Record<string, string> = {
  afterlife: "afterlife-1",
  "wild-and-free": "green-flower",
  "fury-wings": "black-dragon",
  vision: "vision-1",
  "born-to-rule": "born-to-rule",
  "rose-rush": "afterlife-copy-1",
  "dark-romance": "dark-romance",
  "floral-aesthetics": "floral-aesthetics-copy",
  "hoodie-black": "black-optic-wash-hoodie",
  "hoodie-red": "maroon-hoodie",
  "hoodie-blue": "blue-wash-hoodie",
  "hoodie-green": "green-hoodie",
  "hoodie-brown": "brown-wash-hoodie",
  "hoodie-navy": "blue-hoodie",
  signature: "the-signature-jacket",
};
/** ids used by the homepage rail (data/products.ts) that share a Shopify product with a catalogue piece */
const ALIASES: Record<string, string> = { "serpent-crown": "born-to-rule", garden: "floral-aesthetics" };

/** Shopify handle for a piece. Pieces built straight from Shopify use their handle as id. */
export const handleFor = (id: string) => HANDLES[id] ?? HANDLES[ALIASES[id] ?? ""] ?? id;
export const pieceIdForHandle = (handle: string) =>
  Object.keys(HANDLES).find((k) => HANDLES[k] === handle) ?? handle;

/** At or below this many units, a size shows "Only N left". */
export const LOW_STOCK = 3;

export type ShopSize = {
  size: string;
  variantId: string;
  available: boolean;
  /** units left; null when the storefront token can't read inventory */
  quantity: number | null;
};
export type ShopImage = { url: string; alt: string | null; width: number | null; height: number | null };
export type ShopProduct = {
  handle: string;
  title: string;
  description: string;
  tags: string[];
  colour: string | null;
  price: number;
  compareAt: number | null;
  currency: string;
  available: boolean;
  sizes: ShopSize[];
  images: ShopImage[];
  /** units left per variant id (only when the storefront can read inventory) */
  qty: Record<string, number>;
  /** product info metafields (custom namespace), key → value */
  meta: Record<string, string>;
};
export type ShopData = Record<string, ShopProduct>; // keyed by handle

/** Everything published to this storefront's sales channel. */
export const SHOP_PRODUCTS_QUERY = `#graphql
  query BlacmeloShopProducts($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 100, sortKey: CREATED_AT) {
      nodes {
        handle
        title
        description
        tags
        isGiftCard
        availableForSale
        images(first: 30) { nodes { url altText width height } }
        priceRange { minVariantPrice { amount currencyCode } }
        compareAtPriceRange { maxVariantPrice { amount } }
        # keep in step with INFO_METAFIELDS in productInfo.ts
        metafields(
          identifiers: [
            {namespace: "custom", key: "second_description_"}
            {namespace: "custom", key: "second_description"}
            {namespace: "custom", key: "fit_detail"}
            {namespace: "custom", key: "fit_details"}
            {namespace: "custom", key: "fit"}
            {namespace: "custom", key: "fabric_cares"}
            {namespace: "custom", key: "fabric_care"}
            {namespace: "custom", key: "shipping_returns"}
          ]
        ) { key value }
        variants(first: 100) {
          nodes { id availableForSale selectedOptions { name value } }
        }
      }
    }
  }
` as const;

/**
 * Stock counts, asked separately: quantityAvailable needs the storefront's inventory permission,
 * and if it's missing only this query fails, not the page.
 */
export const SHOP_STOCK_QUERY = `#graphql
  query BlacmeloShopStock($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    products(first: 100, sortKey: CREATED_AT) {
      nodes {
        variants(first: 100) { nodes { id quantityAvailable } }
      }
    }
  }
` as const;

/** Load products (and stock when allowed) for the designer pages. */
export async function loadShop(storefront: any): Promise<ShopData> {
  const [data, stock] = await Promise.all([
    storefront.query(SHOP_PRODUCTS_QUERY, { cache: storefront.CacheShort() }),
    storefront.query(SHOP_STOCK_QUERY, { cache: storefront.CacheShort() }).catch((e: unknown) => {
      console.warn("[blacmelo] stock counts unavailable", e);
      return null;
    }),
  ]);
  const qty = new Map<string, number>();
  for (const p of stock?.products?.nodes ?? [])
    for (const v of p.variants?.nodes ?? []) if (typeof v.quantityAvailable === "number") qty.set(v.id, v.quantityAvailable);
  return toShopData(data?.products?.nodes ?? [], qty);
}

/**
 * Which products the homepage sections show, and in what order: the products in two Shopify
 * collections, in the collection's own sort order (set to Manual in admin, so drag-and-drop works).
 *   homepage-latest-drop  -> "Founder's Collection"
 *   homepage-hoodies      -> "Winter Arc Collection"
 * Empty, missing or unreachable collections fall back to the built-in picks.
 */
export const HOME_COLLECTIONS_QUERY = `#graphql
  query BlacmeloHomeCollections($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    drop: collection(handle: "homepage-latest-drop") {
      products(first: 12, sortKey: COLLECTION_DEFAULT) { nodes { handle } }
    }
    hoodies: collection(handle: "homepage-hoodies") {
      products(first: 12, sortKey: COLLECTION_DEFAULT) { nodes { handle } }
    }
  }
` as const;

export type HomePicks = { drop: string[]; hoodies: string[] };

export async function loadHomePicks(storefront: any): Promise<HomePicks> {
  try {
    const data = await storefront.query(HOME_COLLECTIONS_QUERY, { cache: storefront.CacheShort() });
    const handles = (c: any): string[] => (c?.products?.nodes ?? []).map((n: any) => n.handle);
    return { drop: handles(data?.drop), hoodies: handles(data?.hoodies) };
  } catch (e) {
    console.warn("[blacmelo] homepage collections unavailable", e);
    return { drop: [], hoodies: [] };
  }
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];
const sizeRank = (s: string) => {
  const i = SIZE_ORDER.indexOf(s.toUpperCase());
  if (i >= 0) return i;
  const n = parseFloat(s);
  return Number.isFinite(n) ? 100 + n : 1000;
};

export function toShopData(nodes: any[], qty = new Map<string, number>()): ShopData {
  const out: ShopData = {};
  for (const n of nodes ?? []) {
    if (!n?.handle || n.isGiftCard) continue;
    const seen = new Map<string, ShopSize>();
    let colour: string | null = null;
    for (const v of n.variants?.nodes ?? []) {
      const opt = (name: string) => v.selectedOptions?.find((o: any) => o.name.toLowerCase() === name)?.value as string | undefined;
      colour ??= opt("color") ?? opt("colour") ?? null;
      const size = opt("size") ?? (n.variants.nodes.length === 1 ? "One size" : undefined);
      if (!size) continue;
      const q = qty.has(v.id) ? qty.get(v.id)! : null;
      const prev = seen.get(size);
      if (!prev) {
        seen.set(size, { size, variantId: v.id, available: !!v.availableForSale, quantity: q });
      } else {
        // several variants per size (e.g. gender): sell the first one in stock
        if (!prev.available && v.availableForSale) seen.set(size, { size, variantId: v.id, available: true, quantity: q });
      }
    }
    const sizes = [...seen.values()].sort((a, b) => sizeRank(a.size) - sizeRank(b.size));
    const price = Number(n.priceRange?.minVariantPrice?.amount ?? 0);
    const compare = Number(n.compareAtPriceRange?.maxVariantPrice?.amount ?? 0);
    out[n.handle] = {
      handle: n.handle,
      title: n.title,
      description: cleanDescription(n.description ?? ""),
      tags: n.tags ?? [],
      colour,
      price,
      compareAt: compare > price ? compare : null,
      currency: n.priceRange?.minVariantPrice?.currencyCode ?? currency,
      available: !!n.availableForSale,
      sizes,
      images: (n.images?.nodes ?? []).map((i: any) => ({ url: i.url, alt: i.altText ?? null, width: i.width ?? null, height: i.height ?? null })),
      qty: Object.fromEntries((n.variants?.nodes ?? []).filter((v: any) => qty.has(v.id)).map((v: any) => [v.id, qty.get(v.id)!])),
      meta: Object.fromEntries((n.metafields ?? []).filter((m: any) => m?.value).map((m: any) => [m.key, m.value as string])),
    };
  }
  return out;
}

/** set from Shopify's answer; the shop's base currency only until the first products load */
let currency = "AED";
export const storeCurrency = () => currency;

/** A Shopify CDN image at a given width */
export const sized = (url: string, width: number) => `${url}${url.includes("?") ? "&" : "?"}width=${width}`;
export const shotFor = (img: ShopImage): Shot => ({
  src: sized(img.url, 900),
  srcSet: [600, 900, 1400, 2000].map((w) => `${sized(img.url, w)} ${w}w`).join(", "),
  alt: img.alt ?? undefined,
});

/**
 * Write Shopify data onto the designer's catalogue objects, so every component that reads
 * piece.price / piece.sizes / piece.name shows real data.
 */
export function applyShopData(shop: ShopData) {
  for (const p of [...catalogue, ...products]) {
    const s = shop[handleFor(p.id)];
    if (!s) continue;
    currency = s.currency;
    p.name = s.title;
    p.price = s.price;
    if (s.description) p.description = s.description;
    if (s.sizes.length) p.sizes = s.sizes.map((x) => x.size);
    if ("category" in p) {
      const piece = p as Piece;
      piece.media = s.images.length ? s.images.map(shotFor) : undefined;
      piece.compareAt = s.compareAt;
      piece.soldOut = !s.available;
      piece.info = productInfo(s.meta, piece.category, s.description);
    }
  }
  const first = Object.values(shop)[0];
  if (first) currency = first.currency;
}

const categoryFor = (s: ShopProduct): Category | null => {
  const text = `${s.title} ${s.handle} ${s.tags.join(" ")}`.toLowerCase();
  if (/jacket|coat|blazer/.test(text)) return "jackets";
  if (/jean|pant|trouser|short|cargo|jogger/.test(text)) return "pants";
  if (/hoodie|sweat/.test(text)) return "hoodies";
  return "tees";
};

/** A collection piece made only from Shopify data, for products the designer catalogue doesn't know. */
function pieceFromShop(s: ShopProduct): Piece | null {
  const category = categoryFor(s);
  if (!category) return null;
  const media = s.images.map(shotFor);
  const cover = media[0]?.src ?? "";
  return {
    id: s.handle,
    name: s.title,
    colour: s.colour ?? "",
    hex: "#0d0d0d",
    price: s.price,
    currency: s.currency,
    description: s.description,
    details: [],
    image: cover,
    tight: cover,
    sizes: s.sizes.map((x) => x.size),
    category,
    note: s.colour ?? "",
    cover: true,
    media: media.length ? media : undefined,
    compareAt: s.compareAt,
    soldOut: !s.available,
    info: productInfo(s.meta, category, s.description),
  };
}

/**
 * What the collection shows: every product published to this storefront.
 * Designer pieces keep their place and art; products the designer never saw are added from Shopify.
 * Products that aren't published to the storefront (draft, archived, other channels) don't show.
 * If Shopify returned nothing at all (outage), fall back to the designer catalogue so the page isn't empty.
 */
export function liveCatalogue(shop: ShopData): Piece[] {
  const handles = Object.keys(shop);
  if (!handles.length) return catalogue;
  // handles the designer catalogue already shows (the jacket isn't one: it's added from Shopify)
  const known = new Set(catalogue.map((p) => handleFor(p.id)));
  const designer = catalogue.filter((p) => shop[handleFor(p.id)]);
  const extra = handles
    .filter((h) => !known.has(h))
    .map((h) => pieceFromShop(shop[h]))
    .filter((p): p is Piece => !!p);
  return [...designer, ...extra];
}

export function variantFor(shop: ShopData, pieceId: string, size: string) {
  return shop[handleFor(pieceId)]?.sizes.find((s) => s.size === size);
}

/** units left of one variant, or null when unknown */
export function quantityOf(shop: ShopData, variantId: string): number | null {
  for (const p of Object.values(shop)) if (variantId in p.qty) return p.qty[variantId];
  return null;
}

export type SizeStock = { available: boolean; low: number | null; max: number | null; variantId: string | null };
/** Stock for one size of a piece. Unknown pieces/sizes count as available (the cart re-checks). */
export function stockFor(shop: ShopData, pieceId: string, size: string): SizeStock {
  const v = variantFor(shop, pieceId, size);
  if (!v) return { available: !Object.keys(shop).length, low: null, max: null, variantId: null };
  const low = v.available && v.quantity !== null && v.quantity > 0 && v.quantity <= LOW_STOCK ? v.quantity : null;
  return { available: v.available, low, max: v.quantity, variantId: v.variantId };
}
