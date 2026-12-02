
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { Link, useLocation } from "react-router";
import { STORE_INFO } from "~/lib/storeInfo";
import { useSmooth } from "../providers/SmoothScroll";
import { openCollection } from "../collection/route";

if (typeof window !== "undefined") gsap.registerPlugin(useGSAP, ScrollTrigger);

type FooterLink = { label: string; href: string };

/** Same sections and links as the live blacmelo.com footer (Policies, Explore, Contact + socials). */
const COLS: { title: string; links: FooterLink[] }[] = [
  {
    title: "Policies",
    links: [
      { label: "Search", href: "/search" },
      { label: "Return and Refund Policy", href: "/policies/return-policy" },
      { label: "Shipping Policy", href: "/policies/shipping-policy" },
      { label: "Terms of Services", href: "/policies/terms-of-service" },
      { label: "Privacy Policy", href: "/policies/privacy-policy" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "Home", href: "/" },
      { label: "Shop", href: "/collections/all" },
      { label: "About Us", href: "/about" },
      { label: "Contact Us", href: "/contact" },
      { label: "FAQ", href: "/faq" },
    ],
  },
];

const CONTACT_LINKS: FooterLink[] = [
  { label: STORE_INFO.supportEmail, href: `mailto:${STORE_INFO.supportEmail}` },
  ...(STORE_INFO.phone ? [{ label: STORE_INFO.phone.display, href: `tel:${STORE_INFO.phone.tel}` }] : []),
];

const SOCIAL_LINKS: FooterLink[] = [
  { label: "Instagram", href: "https://www.instagram.com/blacmelo/" },
  { label: "Facebook", href: "https://www.facebook.com/blacmelo" },
  ...(STORE_INFO.whatsapp ? [{ label: "WhatsApp", href: `https://wa.me/${STORE_INFO.whatsapp}` }] : []),
];

export default function Footer() {
  const { scrollTo } = useSmooth();
  // the homepage has smooth scrolling and a #top; the other pages (old shell) scroll natively
  const onHome = /^\/([a-z]{2}-[a-z]{2}\/?)?$/i.test(useLocation().pathname);
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-f-letter]",
          { yPercent: 100 },
          {
            yPercent: 0,
            ease: "none",
            stagger: 0.04,
            scrollTrigger: { trigger: "[data-f-word]", start: "top bottom", end: "bottom bottom", scrub: 1 },
          }
        );
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  const link = (href: string) => (e: React.MouseEvent) => {
    if (href === "#collection") {
      e.preventDefault();
      openCollection();
    } else if (href === "#top" && !onHome) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (href.startsWith("#") && href.length > 1) {
      e.preventDefault();
      scrollTo(href);
    }
  };

  const cls = "text-bone/85 transition-colors hover:text-bone";
  const footerLink = (l: FooterLink) => {
    if (l.href.startsWith("/"))
      return (
        <Link to={l.href} prefetch="intent" className={cls}>
          {l.label}
        </Link>
      );
    const external = l.href.startsWith("http");
    return (
      <a
        href={l.href}
        onClick={link(l.href)}
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
        className={cls}
      >
        {l.label}
      </a>
    );
  };

  return (
    <footer ref={root} id="club" className="bm-footer relative overflow-hidden bg-ink pt-[18vh] text-bone">
      <div className="grid grid-cols-12 gap-x-[2vw] gap-y-16 px-[5vw] md:px-[4vw]">
        <div className="col-span-12 md:col-span-5">
          <h2 className="serif text-[clamp(2.4rem,4.4vw,4.4rem)] italic leading-[1]">Join the BLACMELO Club</h2>
          <p className="mt-6 max-w-[36ch] text-[14px] leading-relaxed text-bone/60">
            Early access to new pieces and private sales. We only write when there is something worth reading.
          </p>
          {/* Same as the live site: the club is a Shopify customer account, so this starts Shopify's sign-in / sign-up flow */}
          <Link
            to="/account/login"
            className="mt-10 inline-flex items-center gap-3 border-b border-bone/30 pb-2 text-[15px] transition-colors hover:border-bone"
          >
            Join the club <span aria-hidden>→</span>
          </Link>
        </div>

        <nav
          className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-12 md:col-span-7 md:col-start-6 md:grid-cols-3"
          aria-label="Footer"
        >
          {COLS.map((c) => (
            <div key={c.title}>
              <h3 className="text-[13px] text-bone/45">{c.title}</h3>
              <ul className="mt-5 space-y-3 text-[14px]">
                {c.links.map((l) => (
                  <li key={l.label}>{footerLink(l)}</li>
                ))}
              </ul>
            </div>
          ))}
          <div className="col-span-2 md:col-span-1">
            <h3 className="text-[13px] text-bone/45">Contact</h3>
            <ul className="mt-5 space-y-3 text-[14px]">
              {CONTACT_LINKS.map((l) => (
                <li key={l.label}>{footerLink(l)}</li>
              ))}
              <li className="text-bone/55">Available {STORE_INFO.supportHours}</li>
            </ul>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-[14px]" aria-label="Social">
              {SOCIAL_LINKS.map((l) => (
                <li key={l.label}>{footerLink(l)}</li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="col-span-12 flex flex-col justify-between gap-3 border-t border-bone/10 pt-6 text-[12px] text-bone/45 md:flex-row">
          <p>© 2026 BLACMELO. India.</p>
          <p className="serif text-[14px] italic text-bone/70">Wear your story through BLACMELO.</p>
          <a href="#top" onClick={link("#top")} className="hover:text-bone">
            Back to top
          </a>
        </div>
      </div>

      <div data-f-word className="mt-[8vh] px-[3vw]" aria-hidden>
        <p className="wordmark flex translate-y-[14%] items-end justify-between overflow-hidden text-[13.4vw] text-bone">
          {"BLACMELO".split("").map((c, i) => (
            <span key={i} data-f-letter className="inline-block">
              {c}
            </span>
          ))}
        </p>
      </div>
    </footer>
  );
}
