
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import { openCollection } from "../collection/route";
import { PLACEMENTS, cdnSrcSet, cdnUrl, useBanner } from "~/lib/banners";

if (typeof window !== "undefined") gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Page three: the hoodie campaign, one photograph across the screen with a single small line
 * beside it. The picture settles from a slight push-in; the line rises once it is in view.
 */
export default function Hoodies() {
  const root = useRef<HTMLElement>(null);
  // editable in Shopify admin (Banner, placement "Homepage hoodies banner"); the built-in campaign photo otherwise
  const banner = useBanner(PLACEMENTS.homeHoodies);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-h-img]",
          { scale: 1.08 },
          { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top top", scrub: true } }
        );
        gsap.fromTo(
          "[data-h-fade]",
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 35%" } }
        );
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <section ref={root} id="hoodies" className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#efefed]" aria-labelledby="hoodies-title">
      <picture>
        <source
          media="(max-width: 767px)"
          srcSet={
            banner
              ? cdnSrcSet((banner.mobileImage ?? banner.image).url, [600, 900, 1200])
              : "/campaign/hoodies-banner-mobile-600.webp 600w, /campaign/hoodies-banner-mobile-900.webp 900w, /campaign/hoodies-banner-mobile-1200.webp 1200w"
          }
          sizes="100vw"
        />
        <img
          data-h-img
          src={banner ? cdnUrl(banner.image.url, 1800) : "/campaign/hoodies-banner-1800.webp"}
          srcSet={
            banner
              ? cdnSrcSet(banner.image.url, [1000, 1800, 2560])
              : "/campaign/hoodies-banner-1000.webp 1000w, /campaign/hoodies-banner-1800.webp 1800w, /campaign/hoodies-banner-2560.webp 2560w"
          }
          sizes="100vw"
          alt={
            banner
              ? banner.alt ?? ""
              : "Two models in a pale grey studio wearing BLACMELO hoodies: a washed blue hoodie and a washed brown hoodie."
          }
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
        />
      </picture>

      <div className="absolute left-[5vw] top-[13svh] text-bone md:left-[5vw] md:top-[21vh] md:text-ink">
        {banner?.eyebrow && (
          <p data-h-fade className="mb-2 text-[10px] uppercase tracking-[0.2em] text-bone/70 md:text-[11px] md:text-ink/55">
            {banner.eyebrow}
          </p>
        )}
        <h2 id="hoodies-title" data-h-fade className="serif text-[6vw] italic leading-none md:text-[clamp(1.2rem,1.7vw,1.9rem)]">
          {banner?.heading ?? "Winter Arc Collection"}
        </h2>
        <a
          data-h-fade
          href={banner?.link ?? "#collection"}
          onClick={(e) => {
            if (banner?.link) return;
            e.preventDefault();
            openCollection("hoodies");
          }}
          className="mt-4 inline-block border-b border-bone/60 pb-1 text-[10px] uppercase tracking-[0.2em] text-bone transition-colors hover:border-bone md:border-wine-dark/50 md:text-[11px] md:text-wine-dark md:hover:border-wine-dark"
        >
          {banner?.buttonLabel ?? "Discover"}
        </a>
      </div>
    </section>
  );
}
