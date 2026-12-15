import { Link } from 'react-router-dom'
import LegalPage from './LegalPage'
import { privacyEmail } from '../../utils/legalContact'

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service">
      <p>Mathable provides math practice, lessons, homework, and assessments for personal learning.</p>
      <h2 className="section-title">Age and accounts</h2>
      <p>You must be at least 16 to create an account on your own. If you are under 16, your parent or legal guardian must review these terms and our <Link className="underline" to="/privacy">Privacy Policy</Link> and give permission before you register. Contact us if local law requires another way to confirm permission.</p>
      <p>Use an email address you can access, keep your password private, and only post material you have permission to share. We may remove abusive content or restrict accounts that misuse the service.</p>
      <h2 className="section-title">One-time access passes</h2>
      <p>Each pass is a single payment for the period displayed at checkout. It ends automatically and has no recurring charge. Paddle is the merchant of record and handles payment, receipts, and disputes under its <a className="underline" href="https://www.paddle.com/legal/buyer-terms">Buyer Terms</a>. Review our <Link className="underline" to="/refund">Refund Policy</Link> before purchasing.</p>
      <h2 className="section-title">Deleting your account</h2>
      <p>You can download your data in Profile → Security. Deleting a learner account ends access to its learning history and any remaining paid pass. For help, email <a className="underline" href={`mailto:${privacyEmail}`}>{privacyEmail}</a>.</p>
    </LegalPage>
  )
}
