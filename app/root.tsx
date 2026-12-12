import { Analytics, getShopAnalytics, useNonce } from '@shopify/hydrogen';
import { useJudgeme } from '@judgeme/shopify-hydrogen';
import {
  Outlet,
  useRouteError,
  isRouteErrorResponse,
  type ShouldRevalidateFunction,
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from 'react-router';
import type { Route } from './+types/root';
import favicon from '~/assets/icon_2.png';
import { FOOTER_QUERY, HEADER_QUERY } from '~/lib/fragments';
import { isPrivateExclusive, isClubExclusive } from '~/lib/productExclusivity';
// Core styles (loaded globally)

// Utility styles (loaded globally)

// Layout styles (loaded globally since layout appears on all pages)

// Component-specific and page-specific styles are now imported in their respective components/routes
import { DYNAMIC_HEADER_MENU_QUERY } from '~/graphql/DynamicHeaderMenuQuery';
import { ANNOUNCEMENT_BAR_QUERY } from '~/graphql/AnnouncementBarQuery';
import { parseDynamicHeaderMenu } from '~/lib/dynamicHeaderMenu';
import { parseAnnouncementBar, getFallbackAnnouncements } from '~/lib/announcementBar';
import { BANNERS_QUERY, parseBanners } from '~/lib/banners';
import { SITE_TEXT_QUERY, parseSiteText } from '~/lib/siteText';
import menuManImage from '~/assets/menu/menu_man.jpeg';
import menuWomanImage from '~/assets/menu/menu_woman.jpeg';

export type RootLoader = typeof loader;

/**
 * This is important to avoid re-fetching root queries on sub-navigations
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({
  formMethod,
  currentUrl,
  nextUrl,
}) => {
  // revalidate when a mutation is performed e.g add to cart, login...
  if (formMethod && formMethod !== 'GET') return true;

  // revalidate when manually revalidating via useRevalidator
  if (currentUrl.toString() === nextUrl.toString()) return true;

  // Defaulting to no revalidation for root loader data to improve performance.
  // When using this feature, you risk your UI getting out of sync with your server.
  // Use with caution. If you are uncomfortable with this optimization, update the
  // line below to `return defaultShouldRevalidate` instead.
  // For more details see: https://remix.run/docs/en/main/route/should-revalidate
  return false;
};

/**
 * The main and reset stylesheets are added in the Layout component
 * to prevent a bug in development HMR updates.
 *
 * This avoids the "failed to execute 'insertBefore' on 'Node'" error
 * that occurs after editing and navigating to another page.
 *
 * It's a temporary fix until the issue is resolved.
 * https://github.com/remix-run/remix/issues/9242
 */
export function links() {
  return [
    {rel: 'preconnect', href: 'https://cdn.shopify.com'},
    {rel: 'preconnect', href: 'https://shop.app'},
    {rel: 'icon', type: 'image/png', href: favicon},
    {rel: 'apple-touch-icon', href: favicon},
    {rel: 'shortcut icon', href: favicon},
  ];
}

export async function loader(args: Route.LoaderArgs) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  const { storefront, env } = args.context;

  return {
    ...deferredData,
    ...criticalData,
    publicStoreDomain: env.PUBLIC_STORE_DOMAIN!,
    shop: getShopAnalytics({
      storefront,
      publicStorefrontId: env.PUBLIC_STOREFRONT_ID!,
    }),
    consent: {
      checkoutDomain: env.PUBLIC_CHECKOUT_DOMAIN!,
      storefrontAccessToken: env.PUBLIC_STOREFRONT_API_TOKEN!,
      withPrivacyBanner: false, // STEP 1 DEBUG: disabled to test if consent banner is blocking analytics
      // localize the privacy banner
      country: args.context.storefront.i18n.country,
      language: args.context.storefront.i18n.language,
    },
  };
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({ context }: Route.LoaderArgs) {
  const { storefront } = context;

  const [header, dynamicMenuData, announcementData, bannerData, siteTextData] = await Promise.all([
    storefront.query(HEADER_QUERY, {
      cache: storefront.CacheLong(),
      variables: {
        headerMenuHandle: 'main-menu',
      },
    }),
    // Fetch collections for dynamic header menu
    storefront.query(DYNAMIC_HEADER_MENU_QUERY, {
      cache: storefront.CacheNone(), // Temporarily disable cache for testing
      variables: {
        first: 50,
      },
    }).catch((error: Error) => {
      console.error('Error fetching dynamic menu data:', error);
      return null;
    }),
    // Fetch announcement bar data
    storefront.query(ANNOUNCEMENT_BAR_QUERY, {
      cache: storefront.CacheNone(), // Temporarily disable cache for testing
    }).catch((error: Error) => {
      console.error('Error fetching announcement data:', error);
      return null;
    }),
    // Banners editable in Shopify admin (Content > Metaobjects > Banner); sections fall back to built-in images
    storefront.query(BANNERS_QUERY, {
      cache: storefront.CacheShort(),
    }).catch((error: Error) => {
      console.error('Error fetching banners:', error);
      return null;
    }),
    // Site text editable in Shopify admin (Content > Metaobjects > Site text); empty fields use built-in text
    storefront.query(SITE_TEXT_QUERY, {
      cache: storefront.CacheShort(),
    }).catch((error: Error) => {
      console.error('Error fetching site text:', error);
      return null;
    }),
  ]);

  // Parse dynamic menu data
  const menMenuConfig = parseDynamicHeaderMenu(dynamicMenuData, menuManImage, 'men');
  const womenMenuConfig = parseDynamicHeaderMenu(dynamicMenuData, menuWomanImage, 'women');


  // Parse announcement data
  const announcements = announcementData
    ? parseAnnouncementBar(announcementData)
    : getFallbackAnnouncements();


  const banners = parseBanners(bannerData);
  const siteText = parseSiteText(siteTextData);

  return { header, menMenuConfig, womenMenuConfig, announcements, banners, siteText };
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({ context }: Route.LoaderArgs) {
  const { storefront, customerAccount, cart } = context;

  // defer the footer query (below the fold)
  const footer = storefront
    .query(FOOTER_QUERY, {
      cache: storefront.CacheLong(),
      variables: {
        footerMenuHandle: 'footer', // Adjust to your footer menu handle
      },
    })
    .catch((error: Error) => {
      // Log query errors, but don't throw them so the page can still render
      console.error(error);
      return null;
    });

  // Fetch newly added products for cart recommendations
  const newProducts = storefront
    .query(NEW_PRODUCTS_QUERY, {
      cache: storefront.CacheShort(),
      variables: { first: 8 },
    })
    .then((data: any) => {
      const newProductsConnection = data?.products;
      // Filter out private and club exclusive products
      const filteredNewProducts = (newProductsConnection?.nodes || []).filter((product: any) => {
        return !isPrivateExclusive(product) && !isClubExclusive(product);
      });
      return filteredNewProducts;
    })
    .catch((error: Error) => {
      console.error('Error fetching new products:', error);
      return [];
    });

  return {
    cart: cart.get(),
    isLoggedIn: customerAccount.isLoggedIn(),
    footer,
    newProducts,
    judgeme: {
      shopDomain: (context.env as any).JUDGEME_SHOP_DOMAIN || '',
      publicToken: (context.env as any).JUDGEME_PUBLIC_TOKEN || '',
      cdnHost: (context.env as any).JUDGEME_CDN_HOST || 'https://cdn.judge.me',
      delay: 500,
    },
  };
}

export function Layout({ children }: { children?: React.ReactNode }) {
  const data = useRouteLoaderData<RootLoader>('root');
  const nonce = useNonce();

  return (
    <html lang={data?.consent?.language?.toLowerCase() || 'en'}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <Meta />
        <Links />
        {/* Shopify Global Object */}
        <script dangerouslySetInnerHTML={{
          __html: `window.Shopify = window.Shopify || {}; window.Shopify.shop = "blacmelo.myshopify.com"; window.Shopify.currency = { active: "AED", rate: "1.0" };`
        }} nonce={nonce} />
      </head>
      <body>
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App() {
  const data = useRouteLoaderData<RootLoader>('root');
  const nonce = useNonce();
  useJudgeme({...(data?.judgeme ?? {}), nonce} as any);

  if (!data) {
    return <Outlet />;
  }

  return (
    <Analytics.Provider cart={data.cart} shop={data.shop} consent={data.consent}>
      <Outlet />
    </Analytics.Provider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  let errorMessage = 'The page you are looking for might have been moved or doesn\'t exist.';
  let errorStatus = 500;
  let errorStack: string | undefined;

  if (isRouteErrorResponse(error)) {
    errorMessage = error?.data?.message ?? error.data ?? errorMessage;
    errorStatus = error.status;
  } else if (error instanceof Error) {
    errorMessage = error.message;
    errorStack = error.stack;
  }

  return (
    <div className="route-error-container">
      <div className="route-error-content">
        <div className="route-error-status">{errorStatus}</div>
        <h1 className="route-error-title">
          {errorStatus === 404 ? 'Page Not Found' : 'Something went wrong'}
        </h1>
        <p className="route-error-message">{errorMessage}</p>

        {errorStack && (
          <div className="route-error-details">
            <h3 className="route-error-details-title">Error Stack Trace</h3>
            <pre className="route-error-stack">{errorStack}</pre>
          </div>
        )}

        <div className="route-error-actions">
          <a href="/" className="error-btn-primary">
            Back to Home
          </a>
          <button 
            onClick={() => window.location.reload()} 
            className="error-btn-secondary"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}

const NEW_PRODUCTS_QUERY = `#graphql
  query NewProducts($first: Int!, $country: CountryCode, $language: LanguageCode)
    @inContext(country: $country, language: $language) {
    products(first: $first, sortKey: CREATED_AT, reverse: true) {
      nodes {
        id
        title
        handle
        priceRange {
          minVariantPrice {
            amount
            currencyCode
          }
        }
        tags
        collections(first: 5) {
          nodes {
            handle
          }
        }
        featuredImage {
          url
          altText
          width
          height
        }
      }
    }
  }
` as const;

