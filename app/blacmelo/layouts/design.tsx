import { Outlet, useLoaderData } from "react-router";
import type { LoaderFunctionArgs } from "react-router";
import designStyles from "~/blacmelo/globals.css?url";
import pageStyles from "~/blacmelo/pages.css?url";
import SmoothScroll from "~/blacmelo/components/providers/SmoothScroll";
import StoreProvider from "~/blacmelo/components/providers/Store";
import Nav from "~/blacmelo/components/Nav";
import Footer from "~/blacmelo/components/sections/Footer";
import Collection from "~/blacmelo/components/collection/Collection";
import SignatureJacket from "~/blacmelo/components/signature/SignatureJacket";
import { applyShopData, loadShop } from "~/blacmelo/shopify";

/**
 * The new design's shell for pages other than the homepage (About, Contact, FAQ, policies, search):
 * the same nav, bag, shop overlay and footer as the homepage, around the page's own content.
 */
export const links = () => [
  { rel: "stylesheet", href: designStyles },
  { rel: "stylesheet", href: pageStyles },
];

export async function loader({ context }: LoaderFunctionArgs) {
  const { storefront } = context as any;
  return { shop: await loadShop(storefront) };
}

export default function DesignLayout() {
  const { shop } = useLoaderData<typeof loader>();
  applyShopData(shop);

  return (
    <div className="bm-design">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[100] -translate-y-24 bg-bone px-4 py-2 text-sm text-ink focus:translate-y-0"
      >
        Skip to content
      </a>
      <SmoothScroll>
        <StoreProvider shop={shop}>
          <Nav />
          <main id="main" className="bm-page">
            <span id="top" />
            <Outlet />
          </main>
          <Footer />
          <Collection />
          <SignatureJacket />
        </StoreProvider>
      </SmoothScroll>
      <div className="grain" aria-hidden />
    </div>
  );
}
