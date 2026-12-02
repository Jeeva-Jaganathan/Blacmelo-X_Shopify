import {PLACEMENTS, cdnUrl, useBanner} from '~/lib/banners';

/**
 * Pictures for the About, Contact and FAQ pages, taken from the new site's banners:
 * the homepage hero and hoodies banners (editable in Shopify admin > Content > Metaobjects > Banner,
 * with the built-in images as fallback), a campaign drop shot and the Signature Jacket photograph.
 */
export function usePageImages() {
  const hero = useBanner(PLACEMENTS.homeHero);
  const hoodies = useBanner(PLACEMENTS.homeHoodies);
  return {
    hero: hero ? cdnUrl(hero.image.url, 2000) : '/campaign/hero-2400.webp',
    hoodies: hoodies ? cdnUrl(hoodies.image.url, 1800) : '/campaign/hoodies-banner-1800.webp',
    campaign: '/campaign/drop-afterlife-1200.webp',
    jacket: '/jacket/photo-front-1600.webp',
  };
}
