/**
 * The product page's info rows (Product Details, Fit, Fabric Care, Shipping & Returns) and size charts.
 *
 * Each row reads a product metafield, so it is edited per product in Shopify admin
 * (Products → a product → Metafields). When a product leaves a field empty, the default below shows.
 * The same metafields already hold this content for the old site, so nothing needs re-entering.
 */
import type { Category } from "./data/catalogue";

/** One block of text in an info row: a paragraph or a bulleted list */
export type InfoBlock = { kind: "p"; text: string } | { kind: "ul"; items: string[] };

export type ProductInfo = {
  details: InfoBlock[];
  fit: InfoBlock[];
  care: InfoBlock[];
  shipping: InfoBlock[];
};

/**
 * Metafields asked for each product (the storefront query in shopify.ts lists the same keys). Where the store has two versions of a field
 * (a rich-text one and an older plain-text one), the first one filled in wins.
 */
export const INFO_METAFIELDS = {
  details: ["second_description_", "second_description"],
  fit: ["fit_detail", "fit_details", "fit"],
  care: ["fabric_cares", "fabric_care"],
  shipping: ["shipping_returns"],
} as const;

/** Shipping & Returns when a product doesn't set its own (custom.shipping_returns) */
export const DEFAULT_SHIPPING: InfoBlock[] = [
  {
    kind: "ul",
    items: [
      "Free shipping across India on all prepaid orders",
      "Orders are dispatched within 24–48 hours",
      "Metro cities: 2–4 business days",
      "Rest of India: 4–7 business days",
      "Tracking link sent by SMS and email once your order ships",
    ],
  },
  { kind: "p", text: "Easy 7-day returns and size exchanges on unused items with original tags. All prices are in INR and include GST." },
];

const DEFAULT_FIT: Record<Category, InfoBlock[]> = {
  tees: [{ kind: "ul", items: ["Oversized fit", "Model wears size M", "Take your usual size for the intended loose fit"] }],
  hoodies: [{ kind: "ul", items: ["Designed for an oversized, structured fit", "Model wears size M"] }],
  pants: [{ kind: "ul", items: ["Baggy fit", "Take your usual waist size"] }],
  jackets: [{ kind: "ul", items: ["Designed for a relaxed, slightly oversized fit", "Model wears size M"] }],
};

const DEFAULT_CARE: InfoBlock[] = [
  { kind: "ul", items: ["Machine wash cold, inside out", "Do not tumble dry", "Do not iron directly on print", "Dry flat to keep its shape"] },
];
const DEFAULT_CARE_JACKET: InfoBlock[] = [
  { kind: "ul", items: ["Professional suede clean only", "Do not machine wash", "Avoid prolonged exposure to moisture", "Store in a breathable garment bag"] },
];

const BULLET = /^\s*[●•▪◦\-–*]\s*/;
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

/** Plain text → blocks. Lines starting with a bullet (●, •, -) become a list. */
function fromText(text: string): InfoBlock[] {
  const out: InfoBlock[] = [];
  // "• one •  two" on a single line (as some products have it) counts as separate bullets
  const lines = text
    .split(/\r?\n/)
    .flatMap((l) => (l.split(/[●•]/).filter((x) => x.trim()).length > 1 ? l.split(/(?=[●•])/) : [l]));
  for (const line of lines) {
    if (!line.trim()) continue;
    if (BULLET.test(line)) {
      const item = clean(line.replace(BULLET, ""));
      if (!item) continue;
      const last = out[out.length - 1];
      if (last?.kind === "ul") last.items.push(item);
      else out.push({ kind: "ul", items: [item] });
    } else {
      out.push({ kind: "p", text: clean(line) });
    }
  }
  return out;
}

const textOf = (node: any): string =>
  node?.type === "text" ? String(node.value ?? "") : (node?.children ?? []).map(textOf).join("");

/** Shopify rich text JSON → blocks */
function fromRichText(json: any): InfoBlock[] {
  const out: InfoBlock[] = [];
  for (const node of json?.children ?? []) {
    if (node.type === "list") {
      const items = (node.children ?? []).map((li: any) => clean(textOf(li))).filter(Boolean);
      if (items.length) out.push({ kind: "ul", items });
    } else {
      // paragraphs and headings; a paragraph may itself hold "● a\n● b"
      out.push(...fromText(textOf(node)));
    }
  }
  return out;
}

/** A metafield value (plain text or rich text JSON) → blocks */
export function toBlocks(value: string | null | undefined): InfoBlock[] {
  if (!value?.trim()) return [];
  const v = value.trim();
  if (v.startsWith("{")) {
    try {
      const json: any = JSON.parse(v);
      if (json?.type === "root") return fromRichText(json);
    } catch {
      /* not JSON: treat as text */
    }
  }
  return fromText(v);
}

/** Words that mean a field was left with placeholder text (e.g. a stray "h") */
const meaningful = (b: InfoBlock[]) => b.some((x) => (x.kind === "p" ? x.text.length > 2 : x.items.length > 0));

/** Every "Dubai"/"UAE" in product copy reads "India" on this site */
const indiaOnly = (b: InfoBlock[]): InfoBlock[] => {
  const fix = (s: string) => s.replace(/\bDubai\b/gi, "India").replace(/\b(UAE|United Arab Emirates)\b/g, "India");
  return b.map((x) => (x.kind === "p" ? { kind: "p", text: fix(x.text) } : { kind: "ul", items: x.items.map(fix) }));
};

/** The four info rows for one product, from its metafields (key → value) and description */
export function productInfo(
  metafields: Record<string, string>,
  category: Category,
  description: string,
): ProductInfo {
  const pick = (keys: readonly string[]) => {
    for (const k of keys) {
      const b = toBlocks(metafields[k]);
      if (meaningful(b)) return indiaOnly(b);
    }
    return null;
  };
  // care text that is really a product story (some tees have one in that field) isn't care: skip it
  const care = pick(INFO_METAFIELDS.care);
  const careLooksRight = care && care.some((b) => b.kind === "ul" || /wash|dry|iron|clean|bleach/i.test(b.text));
  return {
    details: pick(INFO_METAFIELDS.details) ?? (description ? indiaOnly([{ kind: "p", text: description }]) : []),
    fit: pick(INFO_METAFIELDS.fit) ?? DEFAULT_FIT[category],
    care: careLooksRight ? care : category === "jackets" ? DEFAULT_CARE_JACKET : DEFAULT_CARE,
    shipping: pick(INFO_METAFIELDS.shipping) ?? DEFAULT_SHIPPING,
  };
}

// ─── Size charts (the same figures as blacmelo.com's size guide) ─────────────

export type Unit = "cm" | "in";
export type SizeChart = {
  title: string;
  /** column headings, after the size column */
  columns: string[];
  /** size → values per column, in cm and inches; inches missing when the chart is cm-only */
  rows: { size: string; cm: number[]; in?: number[] }[];
  note?: string;
};

const IN = 2.54;
const both = (size: string, inches: number[]) => ({ size, in: inches, cm: inches.map((n) => Math.round(n * IN * 100) / 100) });

const TOPS: SizeChart = {
  title: "T-shirts & hoodies",
  columns: ["Chest", "Length", "Shoulder"],
  rows: [
    both("XS", [40, 27, 19]),
    both("S", [42, 27.5, 20]),
    both("M", [44, 28, 21]),
    both("L", [46, 28.5, 22]),
    both("XL", [48, 29, 23]),
    both("XXL", [50, 29.5, 24]),
  ],
  note: "Garment measurements, laid flat. Cut oversized: take your usual size.",
};

const JACKET: SizeChart = {
  title: "Jacket",
  columns: ["Body length", "Chest (½)", "Bottom width", "Sleeve", "Bicep", "Cuff"],
  rows: [
    both("XS", [24.4, 22.0, 20.1, 24.4, 7.7, 5.2]),
    both("S", [24.8, 22.8, 20.9, 24.8, 8.1, 5.3]),
    both("M", [25.2, 23.6, 21.7, 25.2, 8.5, 5.5]),
    both("L", [25.6, 24.4, 22.4, 25.6, 8.9, 5.7]),
    both("XL", [26.0, 25.2, 23.2, 26.0, 9.3, 5.9]),
    both("XXL", [26.4, 26.0, 24.0, 26.4, 9.6, 6.1]),
  ],
  note: "Garment measurements, laid flat.",
};

const cmOnly = (size: string, cm: number[]) => ({ size, cm, in: cm.map((n) => Math.round((n / IN) * 10) / 10) });
const PANTS: SizeChart = {
  title: "Jeans",
  columns: ["Waist", "Hip", "Inseam"],
  rows: [
    cmOnly("XS", [72, 90, 76]),
    cmOnly("S", [76, 94, 77]),
    cmOnly("M", [80, 98, 78]),
    cmOnly("L", [84, 102, 79]),
    cmOnly("XL", [88, 106, 80]),
    cmOnly("XXL", [92, 110, 81]),
  ],
};

export function sizeChartFor(category: Category): SizeChart {
  if (category === "jackets") return JACKET;
  if (category === "pants") return PANTS;
  return TOPS;
}
