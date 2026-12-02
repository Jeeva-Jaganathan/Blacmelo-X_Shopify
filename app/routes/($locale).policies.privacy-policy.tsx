import { STORE_INFO, POLICY_LAST_UPDATED } from '~/lib/storeInfo';

export const meta = () => {
  return [{title: 'Privacy Policy | BLACMELO'}];
};

export default function PrivacyPolicyPage() {
  return (
    <div className="policy-page">
      <div className="policy-header">
        <h1 className="policy-title">Privacy Policy</h1>
        <p className="policy-last-updated">Last Updated: {POLICY_LAST_UPDATED}</p>
      </div>

      <div className="policy-content">

        <h2>1. Information We Collect</h2>
        <p>
          This Privacy Policy explains how BLACMELO, based in India, collects, uses and protects your personal
          data in line with the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.
          We collect information you provide directly to us when you create an account, make a purchase,
          subscribe to our newsletter, or contact us for support. This may include:
        </p>
        <ul>
          <li>Name and contact information, including your mobile number</li>
          <li>Billing and shipping addresses</li>
          <li>Payment information (card, UPI and net banking payments are handled by our payment partners; we never see or store your full card details)</li>
          <li>Purchase history</li>
          <li>Email preferences</li>
        </ul>

        <h2>2. How We Use Your Information</h2>
        <p>
          We use the information we collect to:
        </p>
        <ul>
          <li>Process and fulfill your orders</li>
          <li>Communicate with you about your orders and account</li>
          <li>Send you marketing communications (with your consent)</li>
          <li>Improve our products and services</li>
          <li>Prevent fraud and enhance security</li>
        </ul>

        <h2>3. Information Sharing</h2>
        <p>
          We do not sell or rent your personal information to third parties. We may share your information with:
        </p>
        <ul>
          <li>Service providers who assist with order fulfillment and payment processing</li>
          <li>Shipping carriers to deliver your orders</li>
          <li>Analytics providers to help us improve our website</li>
        </ul>

        <h2>4. Cookies and Tracking</h2>
        <p>
          We use cookies and similar tracking technologies to enhance your browsing experience, analyze site traffic, 
          and personalize content. You can control cookies through your browser settings.
        </p>

        <h2>5. Data Security</h2>
        <p>
          We implement appropriate security measures to protect your personal information. However, no method of 
          transmission over the internet is 100% secure, and we cannot guarantee absolute security.
        </p>

        <h2>6. Your Rights</h2>
        <p>
          Under the Digital Personal Data Protection Act, 2023, you have the right to:
        </p>
        <ul>
          <li>Access and update your personal information</li>
          <li>Request deletion of your data</li>
          <li>Opt-out of marketing communications</li>
          <li>Request a summary of the data we hold about you</li>
          <li>Withdraw your consent at any time</li>
          <li>Raise a grievance with us and, if unresolved, with the Data Protection Board of India</li>
        </ul>

        <h2>7. Children's Privacy</h2>
        <p>
          Our website is not intended for children under 18. We do not knowingly collect personal data from
          children under 18 without verifiable consent from a parent or guardian.
        </p>

        <h2>8. Changes to This Policy</h2>
        <p>
          We may update this Privacy Policy from time to time. We will notify you of any changes by posting the 
          new policy on this page and updating the "Last Updated" date.
        </p>

        <h2>9. Grievance Officer</h2>
        <p>
          For any complaint about how your personal data is handled, contact our Grievance Officer
          {STORE_INFO.grievanceOfficer.name ? `, ${STORE_INFO.grievanceOfficer.name},` : ''} at{' '}
          <a href={`mailto:${STORE_INFO.grievanceOfficer.email}`}>
            {STORE_INFO.grievanceOfficer.email}
          </a>
          . We acknowledge complaints within 48 hours and resolve them within one month.
        </p>

        <h2>10. Contact Us</h2>
        <p>
          If you have questions about this Privacy Policy, please contact us at{' '}
          <a href={`mailto:${STORE_INFO.privacyEmail}`}>
            {STORE_INFO.privacyEmail}
          </a>
        </p>
      </div>
    </div>
  );
}
