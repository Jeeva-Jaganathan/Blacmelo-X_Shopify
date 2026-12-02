import { useEffect } from 'react';
import { Form, useActionData, useLoaderData, useNavigation, data } from 'react-router';
import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from 'react-router';
import { STORE_INFO } from '~/lib/storeInfo';
import banner4 from '~/assets/banner_images/4.jpeg';
import banner2 from '~/assets/banner_images/2.jpeg';
import aboutContactStyles from '~/styles/pages/about-contact.css?url';

export const links = () => [
  { rel: 'stylesheet', href: aboutContactStyles },
];

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  return [
    { title: `BLACMELO | Contact Us` },
    {
      name: 'description',
      content: "Get in touch with BLACMELO - we're here to help.",
    },
  ];
};

export async function loader({ context }: LoaderFunctionArgs) {
  const { storefront } = context;

  const { shop } = await storefront.query(SHOP_CONTACT_QUERY, {
    cache: storefront.CacheLong(),
  });

  return {
    shopName: shop?.name ?? 'BLACMELO',
    shopContactEmail: null,
  };
}

type ContactResult =
  | { status: 'sent' }
  | { status: 'mailto'; href: string }
  | { status: 'error'; message: string };

const MAX = { name: 120, email: 200, subject: 200, message: 5000 };

/**
 * Contact form submission.
 * The Storefront API has no "contact us" mutation, so messages go to CONTACT_FORM_ENDPOINT
 * (any URL that accepts a JSON POST: Formspree, a Zapier/Make webhook, a helpdesk inbox).
 * Without it, the visitor's email app opens with the message filled in, addressed to support.
 */
export async function action({ request, context }: ActionFunctionArgs) {
  const form = await request.formData();
  const field = (k: keyof typeof MAX) => String(form.get(k) ?? '').trim().slice(0, MAX[k]);
  const name = field('name');
  const email = field('email');
  const subject = field('subject');
  const message = field('message');

  // Honeypot: real visitors never see or fill this field
  if (String(form.get('company') ?? '')) return data<ContactResult>({ status: 'sent' });

  if (!name || !subject || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return data<ContactResult>(
      { status: 'error', message: 'Please fill in every field with a valid email address.' },
      { status: 400 },
    );
  }

  const endpoint = context.env.CONTACT_FORM_ENDPOINT;
  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name,
          email,
          _replyto: email,
          subject,
          _subject: `BLACMELO contact: ${subject}`,
          message,
          page: request.url,
        }),
      });
      if (res.ok) return data<ContactResult>({ status: 'sent' });
      console.error('Contact form endpoint returned', res.status);
    } catch (error) {
      console.error('Contact form endpoint failed', error);
    }
  }

  const body = `${message}\n\n— ${name} (${email})`;
  const href = `mailto:${STORE_INFO.supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return data<ContactResult>({ status: 'mailto', href });
}

const SHOP_CONTACT_QUERY = `#graphql
  query ShopContact {
    shop {
      name
    }
  }
` as const;

export default function Contact() {
  const { shopContactEmail } = useLoaderData<typeof loader>();
  const result = useActionData<typeof action>();
  const navigation = useNavigation();
  const sending = navigation.state === 'submitting';

  // No form endpoint configured: hand the message to the visitor's email app
  useEffect(() => {
    if (result?.status === 'mailto') window.location.href = result.href;
  }, [result]);

  // Primary email — always use the support address; fall back to Shopify contact email if set
  const displayEmail = STORE_INFO.supportEmail;
  const storeEmail = shopContactEmail && shopContactEmail !== displayEmail ? shopContactEmail : null;

  return (
    <div className="contact-page">
      {/* Hero Section */}
      <section className="contact-hero-section">
        <div className="contact-hero-content">
          <p className="contact-hero-subtitle">GET IN TOUCH</p>
          <h1 className="contact-hero-title">CONTACT US</h1>
          <p className="contact-hero-description">
            We'd love to hear from you. Send us a message and we'll respond as soon as possible.
          </p>
        </div>
      </section>

      {/* Main Content Section */}
      <section className="contact-main-section">
        {/* Contact Form */}
        <div className="contact-form-container">
          <h2 className="contact-section-title">SEND US A MESSAGE</h2>
          {result?.status === 'sent' ? (
            <p className="contact-info-text" role="status">
              Thank you. Your message has been sent and we'll get back to you within one business day.
            </p>
          ) : (
          <Form method="post" className="contact-form">
            {/* Honeypot for spam bots */}
            <input
              type="text"
              name="company"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
            />
            <div className="contact-form-row">
              <div className="contact-form-group">
                <label htmlFor="name" className="contact-label">Name *</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  required
                  className="contact-input"
                  placeholder="Your name"
                />
              </div>

              <div className="contact-form-group">
                <label htmlFor="email" className="contact-label">Email *</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  required
                  className="contact-input"
                  placeholder="your.email@example.com"
                />
              </div>
            </div>

            <div className="contact-form-group">
              <label htmlFor="subject" className="contact-label">Subject *</label>
              <input
                type="text"
                id="subject"
                name="subject"
                required
                className="contact-input"
                placeholder="How can we help?"
              />
            </div>

            <div className="contact-form-group">
              <label htmlFor="message" className="contact-label">Message *</label>
              <textarea
                id="message"
                name="message"
                rows={6}
                required
                className="contact-textarea"
                placeholder="Tell us more..."
              />
            </div>

            {result?.status === 'error' && (
              <p className="contact-info-text" role="alert">{result.message}</p>
            )}
            {result?.status === 'mailto' && (
              <p className="contact-info-text" role="status">
                Your email app should open with your message ready to send. If it doesn't, email us at{' '}
                <a href={`mailto:${displayEmail}`}>{displayEmail}</a>.
              </p>
            )}

            <button type="submit" className="contact-submit-btn" disabled={sending}>
              {sending ? 'SENDING…' : 'SEND MESSAGE'}
            </button>
          </Form>
          )}
        </div>

        {/* Contact Information with Image */}
        <div className="contact-info-container">
          <div className="contact-info-image">
            <img src={banner4} alt="BLACMELO Store" />
          </div>

          <div className="contact-info-details">
            <div className="contact-info-item">
              <h3 className="contact-info-title">EMAIL</h3>
              <p className="contact-info-text">
                <a href={`mailto:${displayEmail}`}>{displayEmail}</a>
              </p>
              {storeEmail && (
                <p className="contact-info-text">
                  <a href={`mailto:${storeEmail}`}>{storeEmail}</a>
                </p>
              )}
            </div>

            {STORE_INFO.phone && (
              <div className="contact-info-item">
                <h3 className="contact-info-title">PHONE</h3>
                <p className="contact-info-text">
                  <a href={`tel:${STORE_INFO.phone.tel}`}>{STORE_INFO.phone.display}</a>
                </p>
                <p className="contact-info-subtext">{STORE_INFO.supportHours}</p>
              </div>
            )}

            <div className="contact-info-item">
              <h3 className="contact-info-title">ADDRESS</h3>
              <p className="contact-info-text">
                {STORE_INFO.address}
              </p>
            </div>

            <div className="contact-info-item">
              <h3 className="contact-info-title">FOLLOW US</h3>
              <div className="contact-social-links">
                <a href="https://www.instagram.com/blacmelo/" target="_blank" rel="noopener noreferrer">
                  Instagram
                </a>
                <a href="https://www.facebook.com/blacmelo" target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Image Section */}
      <section className="contact-bottom-section">
        <img src={banner2} alt="BLACMELO Collection" />
      </section>
    </div>
  );
}
