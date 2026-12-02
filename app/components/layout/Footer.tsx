import { NavLink, useFetcher } from 'react-router';
import { useState, useEffect } from 'react';
import type { FooterQuery } from 'storefrontapi.generated';
import logo from '~/assets/logos/Logo.avif';
import { STORE_INFO } from '~/lib/storeInfo';

type FooterProps = {
  footer: FooterQuery;
};

function NewsletterForm() {
  const fetcher = useFetcher<any>();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (fetcher.data) {
      if (fetcher.data.success) {
        setMessage(fetcher.data.message);
        setError(null);
      } else if (fetcher.data.error) {
        setError(fetcher.data.error);
        setMessage(null);
      }
    }
  }, [fetcher.data]);

  return (
    <div className="newsletter-container">
      {message ? (
        <p className="newsletter-success">{message}</p>
      ) : (
        <>
          <fetcher.Form method="post" action="/api/newsletter" className="newsletter-form">
            <input
              type="email"
              name="email"
              placeholder="Your email"
              className="newsletter-input"
              aria-label="Email for newsletter"
              required
            />
            <button
              type="submit"
              className="newsletter-button"
              disabled={fetcher.state !== 'idle'}
            >
              {fetcher.state === 'idle' ? 'SUBSCRIBE' : 'SENDING...'}
            </button>
          </fetcher.Form>
          {error && <p className="newsletter-error">{error}</p>}
        </>
      )}
    </div>
  );
}

export function Footer({ }: FooterProps) {
  const [openSections, setOpenSections] = useState<{ [key: string]: boolean }>({});

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  return (
    <footer className="footer">
      <div className="footer-content">
        {/* Desktop Layout */}
        <div className="footer-desktop">
          <div className="footer-section footer-brand">
            <img src={logo} alt="BLACMELO" className="footer-logo-image" />
            <p className="footer-tagline">The missing piece of luxury.</p>
          </div>

          <div className="footer-section">
            <h3 className="footer-heading">Policies</h3>
            <nav className="footer-links">
              <NavLink to="/search">Search</NavLink>
              <NavLink to="/policies/return-policy">Return and Refund Policy</NavLink>
              <NavLink to="/policies/shipping-policy">Shipping Policy</NavLink>
              <NavLink to="/policies/terms-of-service">Terms of Services</NavLink>
              <NavLink to="/policies/privacy-policy">Privacy Policy</NavLink>
            </nav>
          </div>

          <div className="footer-section">
            <h3 className="footer-heading">Explore</h3>
            <nav className="footer-links">
              <NavLink to="/">Home</NavLink>
              <NavLink to="/collections/all">Shop</NavLink>
              <NavLink to="/about">About Us</NavLink>
              <NavLink to="/contact">Contact Us</NavLink>
              <NavLink to="/faq">FAQ</NavLink>
            </nav>
          </div>

          <div className="footer-section">
            <h3 className="footer-heading">Contact</h3>
            <div className="footer-links">
              <a href={`mailto:${STORE_INFO.supportEmail}`}>{STORE_INFO.supportEmail}</a>
              {STORE_INFO.phone && <a href={`tel:${STORE_INFO.phone.tel}`}>{STORE_INFO.phone.display}</a>}
              <p className="footer-support-hours" style={{ fontSize: '14px', fontWeight: 'normal' }}>Available {STORE_INFO.supportHours}</p>
            </div>
          </div>

          <div className="footer-section footer-newsletter">
            <h3 className="footer-heading">NEWSLETTER</h3>
            <NewsletterForm />
            <div className="footer-social">
              <a href="https://www.facebook.com/blacmelo" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2H10C8.89543 2 8 2.89543 8 4V8H6V12H8V20H12V12H14L15 8H12V4H15V2H12Z" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </a>
              <a href="https://www.instagram.com/blacmelo/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect x="2" y="2" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="15" cy="5" r="0.5" fill="currentColor" />
                </svg>
              </a>
              {STORE_INFO.whatsapp && (<a href={`https://wa.me/${STORE_INFO.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                </svg>
              </a>)}
            </div>
          </div>
        </div>

        {/* Mobile Layout */}
        <div className="footer-mobile">
          {/* Logo and Tagline */}
          <div className="footer-mobile-brand">
            <img src={logo} alt="BLACMELO" className="footer-logo-image" />
            <p className="footer-tagline">The missing piece of luxury.</p>
          </div>

          {/* Newsletter Signup */}
          <div className="footer-mobile-newsletter">
            <h3 className="footer-mobile-newsletter-title">The Private Access</h3>
            <p className="footer-mobile-newsletter-subtitle">EARN POINTS & REWARDS ON ALL PURCHASES</p>
            <NewsletterForm />
          </div>

          {/* Collapsible Sections */}
          <div className="footer-mobile-sections">
            {/* Client Services */}
            <div className="footer-mobile-section">
              <button
                className="footer-mobile-toggle"
                onClick={() => toggleSection('help')}
                aria-expanded={openSections.help}
              >
                <span>Policies</span>
                <svg
                  className={`footer-mobile-icon ${openSections.help ? 'rotated' : ''}`}
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {openSections.help && (
                <nav className="footer-mobile-links">
                  <NavLink to="/policies/return-policy">Return and Refund Policy</NavLink>
                  <NavLink to="/policies/shipping-policy">Shipping Policy</NavLink>
                  <NavLink to="/policies/terms-of-service">Terms of Services</NavLink>
                  <NavLink to="/policies/privacy-policy">Privacy Policy</NavLink>
                </nav>
              )}
            </div>

            {/* Company */}
            <div className="footer-mobile-section">
              <button
                className="footer-mobile-toggle"
                onClick={() => toggleSection('company')}
                aria-expanded={openSections.company}
              >
                <span>Explore</span>
                <svg
                  className={`footer-mobile-icon ${openSections.company ? 'rotated' : ''}`}
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {openSections.company && (
                <nav className="footer-mobile-links">
                  <NavLink to="/">Home</NavLink>
                  <NavLink to="/collections/all">Shop</NavLink>
                  <NavLink to="/about">About Us</NavLink>
                  <NavLink to="/contact">Contact Us</NavLink>
                  <NavLink to="/faq">FAQ</NavLink>
                </nav>
              )}
            </div>

            {/* Social */}
            <div className="footer-mobile-section">
              <button
                className="footer-mobile-toggle"
                onClick={() => toggleSection('social')}
                aria-expanded={openSections.social}
              >
                <span>Contact</span>
                <svg
                  className={`footer-mobile-icon ${openSections.social ? 'rotated' : ''}`}
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                >
                  <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
              {openSections.social && (
                <div className="footer-mobile-links">
                  <a href={`mailto:${STORE_INFO.supportEmail}`}>{STORE_INFO.supportEmail}</a>
                  {STORE_INFO.phone && <a href={`tel:${STORE_INFO.phone.tel}`}>{STORE_INFO.phone.display}</a>}
                  <p className="footer-support-hours" style={{ fontSize: '14px', fontWeight: 'normal' }}>Available {STORE_INFO.supportHours}</p>
                  <div className="footer-social" style={{ marginTop: 0 }}>
                    {STORE_INFO.whatsapp && (<a href={`https://wa.me/${STORE_INFO.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                      <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232" />
                      </svg>
                    </a>)}
                    <a href="https://www.instagram.com/blacmelo/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="2" y="2" width="16" height="16" rx="4" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" />
                        <circle cx="15" cy="5" r="0.5" fill="currentColor" />
                      </svg>
                    </a>
                    <a href="https://www.facebook.com/blacmelo" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                      <svg width="22" height="22" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2H10C8.89543 2 8 2.89543 8 4V8H6V12H8V20H12V12H14L15 8H12V4H15V2H12Z" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p className="footer-copyright">
          Copyright © 2026, blacmelo. All rights reserved. See our terms of use and privacy notice.
        </p>
      </div>
    </footer>
  );
}
