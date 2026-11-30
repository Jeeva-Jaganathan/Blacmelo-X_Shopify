/**
 * Banners editable in Shopify admin (Content > Metaobjects > Banner).
 *
 * Each "Banner" entry has a Placement. The storefront shows the newest ACTIVE entry for a
 * placement; when there is none (or the query fails) every section keeps its built-in image,
 * so the site never renders an empty banner.
 */
import {useRouteLoaderData} from 'react-router';

export const BANNER_TYPE = 'blacmelo_banner';

export const PLACEMENTS = {
  homeHero: 'Homepage hero',
  homeHoodies: 'Homepage hoodies banner',
  collection: 'Collection page banner',
} as const;

export type BannerImage = {url: string; width?: number | null; height?: number | null; altText?: string | null};

export type Banner = {
  id: string;
  placement: string;
  collectionHandle?: string;
  image: BannerImage;
  mobileImage?: BannerImage;
  alt?: string;
  eyebrow?: string;
  heading?: string;
  buttonLabel?: string;
  link?: string;
  updatedAt: string;
};

export const BANNERS_QUERY = `#graphql
  query BlacmeloBanners($country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    metaobjects(type: "blacmelo_banner", first: 50, sortKey: "updated_at", reverse: true) {
      nodes {
        id
        updatedAt
        fields {
          key
          value
          reference {
            __typename
            ... on MediaImage { image { url width height altText } }
            ... on Collection { handle }
          }
        }
      }
    }
  }
` as const;

/** Links on our own domains become paths, so a banner link also works on preview deployments. */
function toHref(raw?: string | null) {
  if (!raw) return undefined;
  try {
    const u = new URL(raw);
    if (/(^|\.)blacmelo\.com$|\.myshopify\.com$/.test(u.hostname)) return `${u.pathname}${u.search}${u.hash}`;
    return raw;
  } catch {
    return raw;
  }
}

export function parseBanners(data: any): Banner[] {
  const nodes: any[] = data?.metaobjects?.nodes ?? [];
  const banners: Banner[] = [];
  for (const node of nodes) {
    const f: Record<string, any> = {};
    for (const field of node.fields ?? []) f[field.key] = field;
    const image = f.image?.reference?.image;
    const placement = f.placement?.value;
    if (!image?.url || !placement) continue;
    banners.push({
      id: node.id,
      placement,
      collectionHandle: f.collection?.reference?.handle ?? undefined,
      image,
      mobileImage: f.mobile_image?.reference?.image ?? undefined,
      alt: f.alt_text?.value || image.altText || undefined,
      eyebrow: f.eyebrow?.value || undefined,
      heading: f.heading?.value || undefined,
      buttonLabel: f.button_label?.value || undefined,
      link: toHref(f.link?.value),
      updatedAt: node.updatedAt,
    });
  }
  return banners;
}

/** Newest active banner for a placement (and collection, for collection banners). */
export function pickBanner(banners: Banner[] | undefined | null, placement: string, collectionHandle?: string) {
  return (banners ?? []).find(
    (b) =>
      b.placement === placement &&
      (placement !== PLACEMENTS.collection || (b.collectionHandle && b.collectionHandle === collectionHandle)),
  );
}

/** Reads the banners the root loader fetched. */
export function useBanner(placement: string, collectionHandle?: string) {
  const root = useRouteLoaderData('root') as {banners?: Banner[]} | undefined;
  return pickBanner(root?.banners, placement, collectionHandle);
}

/** Shopify CDN resizing: one srcSet from a single uploaded image. */
export function cdnSrcSet(url: string, widths: number[]) {
  return widths.map((w) => `${cdnUrl(url, w)} ${w}w`).join(', ');
}

export function cdnUrl(url: string, width: number) {
  try {
    const u = new URL(url);
    u.searchParams.set('width', String(width));
    return u.toString();
  } catch {
    return url;
  }
}
