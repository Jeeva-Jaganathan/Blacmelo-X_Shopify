import policyStyles from '~/styles/pages/policy.css?url';

export const links = () => [
  { rel: 'stylesheet', href: policyStyles },
];

import { STORE_INFO } from '~/lib/storeInfo';

export const meta = () => {
  return [{title: 'Return and Refund Policy | BLACMELO'}];
};

export default function ReturnPolicyPage() {
  return (
    <div className="policy-page">
      <div className="policy-header">
        <h1 className="policy-title">Return and Refund Policy</h1>
      </div>

      <div className="policy-content">
        <h2>Returns</h2>
        <p>
          At BLACMELO, we want you to be completely satisfied with your purchase. If for any reason you're not happy 
          with your order, you may return it within {STORE_INFO.returnDays} days of delivery for a full refund or
          size exchange.
        </p>

        <h2>Return Conditions</h2>
        <ul>
          <li>Items must be unworn, unwashed, and in original condition with all tags attached</li>
          <li>Original packaging must be included</li>
          <li>Proof of purchase required</li>
          <li>Sale items are final sale unless defective</li>
        </ul>

        <h2>How to Return</h2>
        <p>
          To initiate a return, please contact our customer service team at{' '}
          <a href={`mailto:${STORE_INFO.supportEmail}`}>{STORE_INFO.supportEmail}</a>{' '}
          with your order number and reason for return. We will arrange a reverse pickup from your address where
          the courier services your pin code; otherwise we will share the address to send it to.
        </p>

        <h2>Refunds</h2>
        <p>
          Once your return is received and inspected, we will send you an email notification. If approved, 
          your refund will be processed within 5–7 business days to your original payment method (card, UPI,
          net banking or wallet).{STORE_INFO.codEnabled ? ' Refunds for Cash on Delivery orders are paid by bank transfer or UPI to the account you share with us.' : ''}
        </p>

        <h2>Exchanges</h2>
        <p>
          We're happy to exchange items for a different size, subject to availability. Please contact us to arrange
          an exchange.
        </p>

        <h2>Questions?</h2>
        <p>
          If you have any questions about our return policy, please contact us at{' '}
          <a href={`mailto:${STORE_INFO.supportEmail}`}>{STORE_INFO.supportEmail}</a>
          {STORE_INFO.phone && (
            <>
              {' '}or call <a href={`tel:${STORE_INFO.phone.tel}`}>{STORE_INFO.phone.display}</a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
