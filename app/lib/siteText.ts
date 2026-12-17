/**
 * Words on the new site that are editable in Shopify admin:
 * Content > Metaobjects > Site text (one entry, handle "site-text").
 * An empty field, or a failed query, falls back to the built-in text below.
 */
import {useRouteLoaderData} from 'react-router';

export const SITE_TEXT_DEFAULTS = {
  ticker: [
    'The missing piece of luxury',
    'Drop 01 - Winter Arc, out now',
    'Heavyweight cotton, cut oversized',
    'Made in limited numbers',
    'Free shipping across India',
  ].join('\n'),
  tees_eyebrow: 'Drop 01 - Winter Arc',
  tees_heading: 'The Tees',
  hoodies_eyebrow: 'Drop 01 - Winter Arc',
  hoodies_heading: 'The Hoodies',
  collection_all: 'Collection',
  collection_tees: 'The Tees',
  collection_hoodies: 'The Hoodies',
  collection_pants: 'The Pants',
  collection_jackets: 'The Jackets',
  // empty = no line under the price
  price_label: '',
};

export type SiteText = typeof SITE_TEXT_DEFAULTS;

export const SITE_TEXT_QUERY = `#graphql
  query BlacmeloSiteText {
    metaobject(handle: {type: "blacmelo_site_text", handle: "site-text"}) {
      fields { key value }
    }
  }
` as const;

export function parseSiteText(data: any): Partial<SiteText> {
  const out: Partial<SiteText> = {};
  for (const f of data?.metaobject?.fields ?? []) {
    const v = typeof f?.value === 'string' ? f.value.trim() : '';
    if (v && f.key in SITE_TEXT_DEFAULTS) (out as any)[f.key] = v;
  }
  return out;
}

/** The site text the root loader fetched, with the built-in text for anything left empty. */
export function useSiteText(): SiteText {
  const root = useRouteLoaderData('root') as {siteText?: Partial<SiteText>} | undefined;
  return {...SITE_TEXT_DEFAULTS, ...(root?.siteText ?? {})};
}

/** Ticker messages: one per line. */
export function tickerLines(t: SiteText) {
  return t.ticker.split('\n').map((s) => s.trim()).filter(Boolean);
}
