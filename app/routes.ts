import {flatRoutes} from '@react-router/fs-routes';
import {
  index,
  layout,
  type RouteConfig,
  type RouteConfigEntry,
} from '@react-router/dev/routes';
import {hydrogenRoutes} from '@shopify/hydrogen';

/**
 * Two shells:
 * - the new BLACMELO design (home for now; more pages move over as they are redesigned)
 * - the legacy shell (old header, footer, styles) for every page not yet redesigned
 */
const OLD_HOME = 'routes/($locale)._index.tsx';

function withoutOldHome(entries: RouteConfigEntry[]): RouteConfigEntry[] {
  return entries
    .filter((e) => e.file !== OLD_HOME)
    .map((e) => (e.children ? {...e, children: withoutOldHome(e.children)} : e));
}

/**
 * Pages already restyled in the new design: they render inside the new shell
 * (new nav, bag, collection overlay and footer) instead of the legacy one.
 */
const DESIGN_PAGE = /routes\/(\(\$locale\)\.)?(about|contact|faq|search|policies\.[^/]*)\.tsx$/;

/** Splits the file routes into [legacy, design]; a parent route (such as ($locale)) goes to both. */
function split(entries: RouteConfigEntry[], suffix = ''): [RouteConfigEntry[], RouteConfigEntry[]] {
  const legacy: RouteConfigEntry[] = [];
  const design: RouteConfigEntry[] = [];
  for (const e of entries) {
    if (DESIGN_PAGE.test(e.file)) {
      design.push(e);
      continue;
    }
    if (!e.children?.length) {
      legacy.push(e);
      continue;
    }
    const [l, d] = split(e.children, suffix);
    legacy.push({...e, children: l});
    if (d.length) design.push({...e, id: `${e.id ?? e.file.replace(/\.tsx?$/, '')}--design`, children: d});
  }
  return [legacy, design];
}

const [legacyRoutes, designRoutes] = split(withoutOldHome(await flatRoutes()));

export default hydrogenRoutes([
  index('blacmelo/routes/home.tsx'),
  layout('blacmelo/layouts/design.tsx', designRoutes),
  layout('layouts/legacy.tsx', legacyRoutes),
]) satisfies RouteConfig;
