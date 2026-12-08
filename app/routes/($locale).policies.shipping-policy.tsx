import policyStyles from '~/styles/pages/policy.css?url';

export const links = () => [
  { rel: 'stylesheet', href: policyStyles },
];

import { STORE_INFO } from '~/lib/storeInfo';

export const meta = () => {
  return [{title: 'Shipping Policy | BLACMELO'}];
};

export default function ShippingPolicyPage() {
  return (
    <div className="policy-page">
      <div className="policy-header">
        <h1 className="policy-title">Shipping Policy</h1>
      </div>

      <div className="policy-content">
        <h2>Shipping Information</h2>
        <p>
          At BLACMELO, we ship across India to bring luxury to your doorstep. All orders are processed and
          dispatched within 24–48 hours and shipped via express courier partners.
        </p>

        <h2>Delivery Times</h2>
        <ul>
          <li>Metro cities: 2–4 business days</li>
          <li>Rest of India: 4–7 business days</li>
          <li>Remote and north-eastern pin codes: up to 10 business days</li>
        </ul>

        <h2>Shipping Costs</h2>
        <div className="policy-highlight">
          <p>
            We offer <strong>FREE SHIPPING</strong> across India on all prepaid orders.
          </p>
        </div>
        {STORE_INFO.codEnabled && (
          <p>Cash on Delivery is available on eligible pin codes; any COD fee is shown at checkout.</p>
        )}
        <p>All prices are in INR and include GST. There are no additional duties or taxes on delivery.</p>

        <h2>Order Tracking</h2>
        <p>
          Once your order ships, you'll receive a tracking link by SMS and email. You can track your order at any
          time through the courier's tracking portal.
        </p>

        <h2>International Orders</h2>
        <p>
          We currently ship within India only. For international enquiries, please write to us and we will let you
          know when shipping to your country opens.
        </p>

        <h2>Questions?</h2>
        <p>
          For shipping inquiries, please contact us at{' '}
          <a href={`mailto:${STORE_INFO.supportEmail}`}>{STORE_INFO.supportEmail}</a>
        </p>
      </div>
    </div>
  );
}
