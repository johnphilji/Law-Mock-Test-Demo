import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service · Panther Law Prep" };

export default function TermsPage() {
  return (
    <>
      <h1>Terms of Service</h1>
      <p className="text-xs text-slate-400">Last updated: 19 December 2026</p>
      <p>
        These terms apply when you use Panther Law Prep. By creating an account you agree to them.
      </p>

      <h2>The service</h2>
      <p>
        Panther Law Prep provides practice mock tests, sectional tests and drills for law examinations. It is an
        independent practice resource and is not affiliated with, or endorsed by, the Bar Council of India or any
        examining body. Practice scores do not predict or guarantee results in any real examination.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate details and keep your password private. You are responsible for activity on your account.</li>
        <li>One account is for one person. Do not share your account or plan.</li>
        <li>We may suspend accounts that break these terms or misuse the service.</li>
      </ul>

      <h2>Plans and payments</h2>
      <ul>
        <li>A plan gives access to all published tests for the period shown at checkout (currently 30 days).</li>
        <li>Plans are a one-time payment and do not renew automatically.</li>
        <li>Prices are shown in Indian rupees and include applicable taxes unless stated otherwise.</li>
        <li>
          If you were charged but did not get access, or were charged twice, email us with your payment ID and we will
          fix it or refund you.
        </li>
      </ul>

      <h2>Acceptable use</h2>
      <ul>
        <li>Do not copy, share, sell or publish questions, solutions or other content from the site.</li>
        <li>Do not try to bypass payment, access other users&apos; data, or disrupt the service.</li>
        <li>Do not use automated tools to scrape or take tests.</li>
      </ul>

      <h2>Content</h2>
      <p>
        All questions, explanations and other content belong to Panther Law Prep or its licensors. We work to keep
        questions accurate; if you think an answer is wrong, use the objection option on the question and we will review it.
      </p>

      <h2>Availability and liability</h2>
      <p>
        We aim to keep the service available but cannot promise it will always be uninterrupted or error-free. To the
        extent the law allows, our liability for any claim is limited to the amount you paid us in the 12 months before it.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms. We will change the date above and tell you by email about significant changes.</p>

      <h2>Contact</h2>
      <p>
        <a href="mailto:support@pantherlawprep.com" className="font-semibold text-brand-700">support@pantherlawprep.com</a>
      </p>
    </>
  );
}
