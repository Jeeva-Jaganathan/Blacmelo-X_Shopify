/**
 * Business details shown on the info pages (Contact, FAQ, policies) and in the legacy footer.
 * Edit them here; every page reads from this one file.
 *
 * Values marked TODO are not confirmed yet. Anything left as null is hidden on the site,
 * so nothing wrong (such as the old UAE number) shows while it is unknown.
 */
export const STORE_INFO = {
  /** Customer support inbox; the contact form falls back to it */
  supportEmail: 'support@blacmelo.com',
  /** Privacy questions and data requests */
  privacyEmail: 'privacy@blacmelo.com',

  /** TODO: Indian support number, e.g. { display: '+91 98765 43210', tel: '+919876543210' }. Null hides it. */
  phone: null as null | { display: string; tel: string },
  /** TODO: WhatsApp number in international format without "+", e.g. '919876543210'. Null hides the icon. */
  whatsapp: null as null | string,

  /** TODO: confirm support hours */
  supportHours: 'Mon–Sat, 10am–6pm IST',

  /** TODO: full registered business address. Shown on Contact and in the policies. */
  address: 'India',
  /** TODO: city whose courts have jurisdiction (Terms of Service), usually where the business is registered */
  jurisdictionCity: null as null | string,

  /**
   * TODO: grievance officer required by India's Consumer Protection (E-Commerce) Rules, 2020
   * and the IT Rules, 2011. Name is hidden while null; the email always shows.
   */
  grievanceOfficer: {
    name: null as null | string,
    email: 'support@blacmelo.com',
  },

  /** Return window in days. TODO: confirm (product pages also say 7 days). */
  returnDays: 7,
  /** Whether Cash on Delivery is offered. TODO: confirm; COD text is hidden while false. */
  codEnabled: false,
} as const;

export const POLICY_LAST_UPDATED = 'December 2, 2026';
