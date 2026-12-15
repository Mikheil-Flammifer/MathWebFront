import LegalPage from './LegalPage'

export default function RefundPage() {
  return (
    <LegalPage title="Refund Policy">
      <h2 className="section-title">One-time passes</h2>
      <p>Mathable access passes are one-time purchases for the period shown at checkout. Access ends automatically at the end of the pass period. There are no recurring charges.</p>
      <h2 className="section-title">Refunds and statutory rights</h2>
      <p>Mathable does not offer voluntary refunds for one-time passes, including if you change your mind or do not use the pass. Statutory refund and withdrawal rights still apply. Paddle is the merchant of record and can issue refunds under its policies and applicable law.</p>
      <p>For a billing problem, refund request, or applicable right to withdraw, use the support link on your receipt or visit <a className="underline" href="https://paddle.net/">Paddle Buyer Support</a>. Review <a className="underline" href="https://www.paddle.com/legal/refund-policy">Paddle’s Refund Policy</a> for eligibility and instructions.</p>
      <h2 className="section-title">Pass access after a payment adjustment</h2>
      <p>A refund, credit, or chargeback does not automatically end access in Mathable. An active pass runs until its scheduled expiry while the account remains open.</p>
    </LegalPage>
  )
}
