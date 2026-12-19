import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy · Panther Law Prep" };

export default function PrivacyPage() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p className="text-xs text-slate-400">Last updated: 19 December 2026</p>
      <p>
        Panther Law Prep (&quot;we&quot;, &quot;us&quot;) runs an online mock-test service for law examinations. This policy
        explains what personal information we collect, why, and the choices you have.
      </p>

      <h2>Information we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your name, email address and, if you add it, your mobile number.</li>
        <li>
          <strong>Google or Microsoft sign-in:</strong> if you choose to sign in this way, we receive your name, email
          address and an account identifier from that provider. We do not receive your password and we do not access
          your contacts, files or any other data.
        </li>
        <li><strong>Test activity:</strong> the tests you take, your answers, scores and time spent.</li>
        <li>
          <strong>Payments:</strong> payments are processed by Razorpay. We receive the payment status, amount and
          reference IDs. We never see or store your card, UPI or bank details.
        </li>
        <li><strong>Technical data:</strong> IP address and basic device information, used for security and to prevent abuse.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To create and secure your account and let you sign in.</li>
        <li>To run mock tests, calculate scores and show your results and analysis.</li>
        <li>To process payments and give you access to the plan you bought.</li>
        <li>To send account emails such as verification codes, password resets and receipts.</li>
        <li>To respond to support requests and to protect the service from fraud and misuse.</li>
      </ul>
      <p>We do not sell your personal information and we do not use it for advertising.</p>

      <h2>Who we share it with</h2>
      <p>Only with the service providers we need to run the site, under their own privacy terms:</p>
      <ul>
        <li>Supabase (database hosting and email delivery)</li>
        <li>Vercel (website hosting)</li>
        <li>Razorpay (payments)</li>
        <li>Google or Microsoft, only if you use them to sign in</li>
      </ul>
      <p>We may also disclose information where the law requires it.</p>

      <h2>How long we keep it</h2>
      <p>
        We keep your account and test history while your account is open. Payment records are kept for as long as tax
        and accounting law requires. You can ask us to delete your account at any time.
      </p>

      <h2>Your choices</h2>
      <ul>
        <li>You can update your name and contact details in Account settings.</li>
        <li>You can disconnect Google or Microsoft sign-in in Account settings.</li>
        <li>
          You can ask for a copy of your data, a correction, or deletion of your account by emailing{" "}
          <a href="mailto:support@pantherlawprep.com" className="font-semibold text-brand-700">support@pantherlawprep.com</a>.
        </li>
      </ul>

      <h2>Security</h2>
      <p>
        Passwords are stored only as secure hashes, connections are encrypted (HTTPS), and access to data is limited to
        what is needed to run the service.
      </p>

      <h2>Changes</h2>
      <p>If we change this policy we will update the date above, and tell you by email for significant changes.</p>

      <h2>Contact</h2>
      <p>
        Questions about privacy: <a href="mailto:support@pantherlawprep.com" className="font-semibold text-brand-700">support@pantherlawprep.com</a>
      </p>
    </>
  );
}
