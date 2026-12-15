import { Link } from 'react-router-dom'
import LegalPage from './LegalPage'
import { privacyEmail } from '../../utils/legalContact'

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <p>Mathable is responsible for the personal data described here. For privacy requests or questions, email <a className="underline" href={`mailto:${privacyEmail}`}>{privacyEmail}</a>.</p>
      <h2 className="section-title">What we collect and why</h2>
      <p>We use your name, email address, password hash, age eligibility confirmation, and optional profile photo to administer and secure your account. We process attempts, progress, homework and exam records, comments, votes, and notifications to deliver the learning features you use. Your profile name and photo can appear alongside comments. Assigned work and results are visible to the teacher who assigned them.</p>
      <p>We use order references and pass details to deliver and support purchases. We use technical information, such as IP addresses and request logs, to operate the service and prevent abuse. Where GDPR applies, we process data to provide the service you request, for legitimate interests such as security and service support, to meet legal obligations, and with your consent for optional browser diagnostics.</p>
      <h2 className="section-title">Children’s accounts</h2>
      <p>The minimum age to sign up independently is 16. Learners under 16 need permission from a parent or legal guardian before registering. A parent or guardian can contact us to confirm or withdraw permission or request access to or deletion of their child’s data. We may ask for information to verify the request or permission where required.</p>
      <h2 className="section-title">Who receives data</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>Paddle</strong> handles purchases as merchant of record. Its <a className="underline" href="https://www.paddle.com/legal/privacy">Privacy Policy</a> covers its payment and billing data.</li>
        <li><strong>Brevo</strong> delivers verification, password reset, and other account emails.</li>
        <li><strong>NATbox</strong> hosts the primary site and application. <strong>Synteq</strong> may also serve Mathable on its hosted address.</li>
        <li><strong>Neon</strong> hosts PostgreSQL when the managed database is used.</li>
        <li><strong>Cloudflare</strong> handles requests sent through Mathable’s Worker address.</li>
        <li><strong>Amazon Web Services (Amazon S3)</strong> stores media or backup files on deployments configured to use it.</li>
        <li><strong>Google Fonts</strong> serves typefaces, which involves a request from your browser to Google.</li>
        <li><strong>Desmos</strong> and <strong>GeoGebra</strong> receive a browser request when you choose to load one of their interactive graphs in a problem or assignment.</li>
        <li><strong>Sentry</strong> receives browser error and performance diagnostics when enabled in the deployment and accepted by the visitor.</li>
      </ul>
      <p>Some providers may process data outside your country or the European Economic Area. Where GDPR applies, transfers require a valid mechanism, such as a European Commission adequacy decision or standard contractual clauses with appropriate safeguards. Email us to ask which safeguards apply and how to get a copy.</p>
      <h2 className="section-title">Cookies and browser storage</h2>
      <p>We use essential cookies to keep you signed in and browser storage to maintain your session and remember your preferences. You can enable or withdraw optional diagnostics in Cookie settings when diagnostics are offered. Desmos and GeoGebra graphs load only when you choose to open them. When you choose to proceed to Paddle, its checkout loads to process payment and prevent fraud. <a className="underline" href="https://www.paddle.com/legal/privacy">Paddle’s Privacy Policy</a> explains its cookie practices.</p>
      <h2 className="section-title">Retention and your rights</h2>
      <p>We keep account and learning records while the account is in use or as needed to provide the service. Deleting a learner account removes it and its associated learning and session data from the live application. Limited payment or dispute records may be retained for accounting, legal obligations, and disputes. Backup copies may persist until rotation.</p>
      <p>Go to Profile → Security to download your account data or delete a learner account. For staff account deletion or to request access, correction, restriction, objection, portability, or withdrawal of consent, contact us by email. Where GDPR applies, we respond within one month and tell you within that period if a permitted extension is needed. You can also lodge a complaint with your data protection authority.</p>
      <p>See our <Link className="underline" to="/terms">Terms of Service</Link> for account and purchase terms.</p>
    </LegalPage>
  )
}
