import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { CartForm } from "@shopify/hydrogen";
import type { Product } from "~/blacmelo/data/products";
import { catalogue, type Piece } from "~/blacmelo/data/catalogue";
import { handleFor, liveCatalogue, pieceIdForHandle, quantityOf, sized, stockFor, variantFor, type ShopData, type SizeStock } from "~/blacmelo/shopify";

/**
 * The bag, backed by the real Shopify cart. Components keep the designer's interface
 * (items, count, add, remove, ...); only this file knows about Shopify.
 */
export type BagItem = {
  key: string;
  id: string;
  variantId: string;
  name: string;
  colour: string;
  image: string;
  size: string;
  price: number;
  qty: number;
};

type Store = {
  items: BagItem[];
  count: number;
  subtotal: number;
  /** add qty (default 1) of a size; capped at the stock left */
  add: (p: Product, size: string, qty?: number) => void;
  remove: (key: string) => void;
  /** change a bag line's quantity; capped at the stock left */
  setQty: (key: string, qty: number) => void;
  /** most units of a variant a customer can have in total, or null when unknown */
  maxFor: (variantId: string) => number | null;
  /** units of a variant already in the bag */
  inBag: (variantId: string) => number;
  bagOpen: boolean;
  setBagOpen: (v: boolean) => void;
  toast: string | null;
  checkoutUrl: string | null;
  busy: boolean;
  /** raw Shopify data, keyed by handle */
  shop: ShopData;
  /** every piece on sale in this storefront (see liveCatalogue) */
  pieces: Piece[];
  /** stock for one size of a piece */
  stock: (pieceId: string, size: string) => SizeStock;
};

const StoreCtx = createContext<Store | null>(null);

export const useStore = () => {
  const s = useContext(StoreCtx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
};

function toItems(cart: any): BagItem[] {
  return (cart?.lines?.nodes ?? []).map((l: any) => {
    const m = l.merchandise ?? {};
    const handle = m.product?.handle ?? "";
    const piece = catalogue.find((p) => p.id === pieceIdForHandle(handle));
    const size = m.selectedOptions?.find((o: any) => o.name.toLowerCase() === "size")?.value ?? m.title ?? "";
    return {
      key: l.id,
      id: piece?.id ?? handle,
      variantId: m.id ?? "",
      name: piece?.name ?? m.product?.title ?? "",
      colour: piece?.colour ?? "",
      // the Shopify photo of the variant (falls back to the product's first photo)
      image: m.image?.url ? sized(m.image.url, 300) : (piece?.media?.[0]?.src ?? piece?.tight ?? ""),
      size,
      price: Number(l.cost?.amountPerQuantity?.amount ?? m.price?.amount ?? 0),
      qty: l.quantity,
    };
  });
}

const cartInput = (action: string, inputs: Record<string, unknown>) => ({
  [CartForm.INPUT_NAME]: JSON.stringify({ action, inputs }),
});

export default function StoreProvider({ shop, children }: { shop: ShopData; children: React.ReactNode }) {
  const root = useRouteLoaderData("root") as { cart?: Promise<any> } | undefined;
  const [cart, setCart] = useState<any>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetcher = useFetcher<{ cart?: any; errors?: any[] }>();

  // set while a change we made is on its way to Shopify: the bag shows it already,
  // and an older cart arriving from the root loader mustn't overwrite it
  const pending = useRef(false);

  // the cart arrives deferred from the root loader
  useEffect(() => {
    let live = true;
    Promise.resolve(root?.cart).then((c) => live && c !== undefined && !pending.current && setCart(c));
    return () => {
      live = false;
    };
  }, [root?.cart]);

  // every cart mutation returns the updated cart
  useEffect(() => {
    if (fetcher.state !== "idle") return;
    if (fetcher.data?.cart) setCart(fetcher.data.cart);
    pending.current = false;
  }, [fetcher.state, fetcher.data]);

  const say = useCallback((msg: string) => {
    setToast(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const items = useMemo(() => toItems(cart), [cart]);
  const inBag = useCallback(
    (variantId: string) => items.filter((i) => i.variantId === variantId).reduce((n, i) => n + i.qty, 0),
    [items]
  );
  const maxFor = useCallback((variantId: string) => quantityOf(shop, variantId), [shop]);

  const add = useCallback(
    (p: Product, size: string, qty = 1) => {
      const v = variantFor(shop, p.id, size);
      if (!v) return say(`${p.name} isn't available to order yet`);
      if (!v.available) return say(`${p.name}, size ${size} is sold out`);
      const max = quantityOf(shop, v.variantId);
      const have = inBag(v.variantId);
      let n = Math.max(1, Math.floor(qty));
      if (max !== null && have + n > max) {
        n = max - have;
        if (n <= 0) {
          setBagOpen(true);
          return say(`Maximum stock available: all ${max} are already in your bag`);
        }
      }
      // show it in the bag straight away; Shopify's answer replaces this a moment later
      const handle = handleFor(p.id);
      const sp = shop[handle];
      pending.current = true;
      setCart((c: any) => {
        const nodes: any[] = c?.lines?.nodes ?? [];
        const existing = nodes.find((l) => l.merchandise?.id === v.variantId);
        const next = existing
          ? nodes.map((l) => (l === existing ? { ...l, quantity: l.quantity + n } : l))
          : [
              ...nodes,
              {
                id: `pending-${v.variantId}`,
                quantity: n,
                cost: { amountPerQuantity: { amount: String(sp?.price ?? p.price) } },
                merchandise: {
                  id: v.variantId,
                  title: size,
                  selectedOptions: [{ name: "Size", value: size }],
                  image: sp?.images[0] ? { url: sp.images[0].url } : null,
                  product: { handle, title: sp?.title ?? p.name },
                },
              },
            ];
        return { ...(c ?? {}), lines: { ...(c?.lines ?? {}), nodes: next } };
      });
      fetcher.submit(cartInput(CartForm.ACTIONS.LinesAdd, { lines: [{ merchandiseId: v.variantId, quantity: n }] }), {
        method: "POST",
        action: "/cart",
      });
      say(
        max !== null && n < qty
          ? `Maximum stock available: added ${n} of ${p.name}, size ${size}`
          : `${p.name}, size ${size}${n > 1 ? ` ×${n}` : ""} added to your bag`
      );
      // take them straight to the bag
      setBagOpen(true);
    },
    [shop, fetcher, say, inBag]
  );

  const setQty = useCallback(
    (key: string, qty: number) => {
      const line = items.find((i) => i.key === key);
      if (!line) return;
      const max = quantityOf(shop, line.variantId);
      let n = Math.max(0, Math.floor(qty));
      if (max !== null && n > max) {
        n = max;
        say(`Maximum stock available: ${max}`);
      }
      if (n === line.qty) return;
      if (key.startsWith("pending-")) return; // still being added; Shopify hasn't given it an id yet
      pending.current = true;
      setCart((c: any) =>
        c
          ? {
              ...c,
              lines: {
                ...c.lines,
                nodes: c.lines.nodes
                  .map((l: any) => (l.id === key ? { ...l, quantity: n } : l))
                  .filter((l: any) => l.quantity > 0),
              },
            }
          : c
      );
      fetcher.submit(cartInput(CartForm.ACTIONS.LinesUpdate, { lines: [{ id: key, quantity: n }] }), { method: "POST", action: "/cart" });
    },
    [items, shop, fetcher, say]
  );

  const remove = useCallback(
    (key: string) => {
      setCart((c: any) =>
        c ? { ...c, lines: { ...c.lines, nodes: c.lines.nodes.filter((l: any) => l.id !== key) } } : c
      );
      if (key.startsWith("pending-")) return;
      pending.current = true;
      fetcher.submit(cartInput(CartForm.ACTIONS.LinesRemove, { lineIds: [key] }), { method: "POST", action: "/cart" });
    },
    [fetcher]
  );

  // pants are coming soon: hidden everywhere on the site (grid, search, recently viewed, homepage)
  const pieces = useMemo(() => liveCatalogue(shop).filter((p) => p.category !== "pants"), [shop]);
  const stock = useCallback((pieceId: string, size: string) => stockFor(shop, pieceId, size), [shop]);

  const value = useMemo<Store>(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      subtotal: items.reduce((n, i) => n + i.qty * i.price, 0),
      add,
      remove,
      setQty,
      maxFor,
      inBag,
      bagOpen,
      setBagOpen,
      toast,
      checkoutUrl: cart?.checkoutUrl ?? null,
      busy: fetcher.state !== "idle",
      shop,
      pieces,
      stock,
    }),
    [items, add, remove, setQty, maxFor, inBag, bagOpen, toast, cart, fetcher.state, shop, pieces, stock]
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
