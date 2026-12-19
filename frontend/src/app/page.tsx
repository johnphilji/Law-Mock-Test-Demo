"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/ui/brand";
import { useRouter } from "next/navigation";
import "./landing.css";

export default function Home() {
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [counts, setCounts] = useState<{ MOCK: number; SECTIONAL: number; TOPIC: number } | null>(null);

  // Live catalogue counts, so the hero never advertises tests that don't exist.
  useEffect(() => {
    fetch("/api/tests")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { tests?: { type: string }[] } | null) => {
        const c = { MOCK: 0, SECTIONAL: 0, TOPIC: 0 };
        for (const t of d?.tests ?? []) if (t.type in c) c[t.type as keyof typeof c] += 1;
        setCounts(c);
      })
      .catch(() => {});
  }, []);

  const pad = (n: number | undefined) => (n === undefined ? "—" : n === 0 ? "Coming soon" : String(n));

  // /checkout is protected: signed-out visitors are sent to sign in and come back here.
  const handlePay = () => {
    router.push("/checkout");
  };

  const handleLogin = () => {
    router.push("/login");
  };

  return (
    <div className="landing-scope">
      <nav className="nav">
        <div className="nav-inner">
          <div className="brand" onClick={() => window.scrollTo(0,0)}>
            <BrandMark size={36} tone="navy" />
            Panther Law Prep
          </div>
          <div className="nav-links">
            <a onClick={() => window.scrollTo(0,0)}>Home</a>
            <a href="#features">Test Series</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="nav-cta">
            <button className="btn btn-ghost btn-sm" onClick={() => router.push("/login")}>
              Student Login
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => router.push("/register")}>
              Sign up
            </button>
          </div>
          <button
            className="nav-menu-toggle"
            aria-label="Toggle menu"
            onClick={() => setMobileNavOpen(o => !o)}
          >
            <span /><span /><span />
          </button>
        </div>
        <div className={`mobile-nav${mobileNavOpen ? " open" : ""}`}>
          <a onClick={() => { window.scrollTo(0,0); setMobileNavOpen(false); }}>Home</a>
          <a href="#features" onClick={() => setMobileNavOpen(false)}>Test Series</a>
          <a href="#pricing" onClick={() => setMobileNavOpen(false)}>Pricing</a>
          <a href="#faq" onClick={() => setMobileNavOpen(false)}>FAQ</a>
          <button className="btn btn-ghost btn-sm" style={{margin:"8px 24px 0"}} onClick={() => { setMobileNavOpen(false); router.push("/login"); }}>
            Student Login
          </button>
          <button className="btn btn-primary btn-sm" style={{margin:"8px 24px 0"}} onClick={() => { setMobileNavOpen(false); router.push("/register"); }}>
            Sign up
          </button>
        </div>
      </nav>

      {/* LANDING VIEW */}
      <div className="view active" id="view-landing">
        <div className="hero">
          <div>
            <span className="eyebrow">AIBE · Mock Tests</span>
            <h1>Train sharp.<br/><em>Walk in sharp.</em></h1>
            <p className="lede">Full-length mock tests, section-wise papers and topic drills built to the AIBE pattern — negative-marking-free MCQs across all 19 subjects, with instant scoring.</p>
            <div className="hero-actions">
              <button className="btn btn-primary" onClick={handlePay}>Get 30-day access — ₹49</button>
              <a className="btn btn-ghost" href="#features">See what&apos;s inside</a>
            </div>
            <div className="hero-note"><strong>No subscription trap.</strong> One payment, thirty days, full access — then it simply locks.</div>
          </div>
          <div className="docket-card">
            <div className="docket-inner">
              <div className="docket-row"><span>PANTHER · TEST LIBRARY</span><span style={{ color: "var(--brass)" }}>● LIVE</span></div>
              <div className="docket-title">Prepare. Analyze. Achieve.</div>
              <div className="docket-stat"><span>Mock tests (full length)</span><b>{pad(counts?.MOCK)}</b></div>
              <div className="docket-stat"><span>Sectional tests</span><b>{pad(counts?.SECTIONAL)}</b></div>
              <div className="docket-stat"><span>Topic-wise drills</span><b>{pad(counts?.TOPIC)}</b></div>
              <div className="docket-stat"><span>Validity</span><b>30 DAYS</b></div>
              <div className="docket-seal">◆ ₹49 flat, no auto-renewal</div>
            </div>
          </div>
        </div>

        <div className="section reveal in-view" id="features">
          <div className="section-head">
            <div className="kicker">What&apos;s inside</div>
            <h2>Three ways to drill, one exam pattern.</h2>
            <p>Every question is written to the AIBE&apos;s open-book, multiple-choice format so the format itself stops being a surprise on exam day.</p>
          </div>
          <div className="grid-3">
            <div className="feature-card">
              <span className="feature-num">01</span>
              <h3>Full mock tests</h3>
              <p>100-question, 3.5-hour simulations across all 19 AIBE subjects — sit them like the real thing, timer included.</p>
            </div>
            <div className="feature-card">
              <span className="feature-num">02</span>
              <h3>Sectional tests</h3>
              <p>Subject-by-subject papers — Constitutional Law, CrPC, IPC, Evidence Act and more — for focused revision blocks.</p>
            </div>
            <div className="feature-card">
              <span className="feature-num">03</span>
              <h3>Topic-centric drills</h3>
              <p>Short, high-frequency-topic sets — bail provisions, dying declarations, writ jurisdiction — for last-mile practice.</p>
            </div>
          </div>
        </div>

        <div className="section reveal in-view">
          <div className="section-head">
            <div className="kicker">How it works</div>
            <h2>Three steps, ninety seconds.</h2>
          </div>
          <div className="steps">
            <div className="step"><div className="step-num">1</div><h3>Create an account</h3><p>Sign up with your name and email — takes ten seconds.</p></div>
            <div className="step"><div className="step-num">2</div><h3>Pay ₹49</h3><p>One flat payment unlocks every test in the library for 30 days.</p></div>
            <div className="step"><div className="step-num">3</div><h3>Practice daily</h3><p>Attempt mocks, sectionals and topic drills as many times as you like until day 30.</p></div>
          </div>
        </div>

        <div className="section reveal in-view" id="pricing">
          <div className="section-head" style={{ margin: "0 auto 40px", textAlign: "center", maxWidth: "520px" }}>
            <div className="kicker" style={{ textAlign: "center" }}>Pricing</div>
            <h2>One price. No renewal surprises.</h2>
          </div>
          <div className="pricing-wrap">
            <div className="price-card">
              <div className="price-top">
                <div>
                  <div style={{ fontSize: "12px", color: "var(--brass-light)" }}>FULL ACCESS PASS</div>
                  <div className="price-amount">₹49 <span>/ 30 days</span></div>
                </div>
              </div>
              <ul className="price-list">
                <li>Unlimited attempts on every mock test</li>
                <li>Unlimited attempts on all sectional tests</li>
                <li>Unlimited attempts on every topic drill</li>
                <li>Instant scoring and answer review</li>
                <li>Access ends automatically after 30 days — no card stored, no auto-debit</li>
              </ul>
              <button className="btn btn-primary btn-block" onClick={handlePay}>Get access — ₹49</button>
            </div>
          </div>
        </div>

        <div className="section reveal in-view" id="faq">
          <div className="section-head" style={{ margin: "0 auto 32px", textAlign: "center", maxWidth: "560px" }}>
            <div className="kicker" style={{ textAlign: "center" }}>Questions</div>
            <h2>Before you pay ₹49</h2>
          </div>
          <div className="faq-list">
            <details className="faq-item">
              <summary>What happens after the 30 days end?</summary>
              <p>Your account and past scores stay saved — only the tests themselves lock. Pay ₹49 again any time to unlock another 30 days; nothing auto-renews or auto-charges you.</p>
            </details>
            <details className="faq-item">
              <summary>Is this affiliated with the Bar Council of India?</summary>
              <p>No. Panther Law Prep is an independent mock-test resource built to the AIBE&apos;s pattern — it isn&apos;t run or endorsed by the Bar Council of India.</p>
            </details>
            <details className="faq-item">
              <summary>Can I retake a test as many times as I want?</summary>
              <p>Yes — every mock, sectional and topic test can be attempted as many times as you like within your 30-day window. Only your most recent score is shown on the dashboard, but nothing stops you from practising a test again.</p>
            </details>
            <details className="faq-item">
              <summary>Do you offer refunds?</summary>
              <p>Since ₹49 unlocks the full library instantly, we don&apos;t offer refunds once a payment is made — the price is intentionally kept low so you can try it without much risk.</p>
            </details>
            <details className="faq-item">
              <summary>Will more tests be added during my 30 days?</summary>
              <p>Yes — new mock, sectional and topic tests are added over time, and anything published during your active access is included at no extra cost.</p>
            </details>
          </div>
        </div>

        <footer>
          <BrandMark size={44} tone="navy" className="mx-auto mb-3" />
          <div>Panther Law Prep is an independent mock-test resource and is not affiliated with the Bar Council of India. © {new Date().getFullYear()}.</div>
          <div style={{ marginTop: 8, fontSize: 12, display: "flex", gap: 16, justifyContent: "center" }}>
            <a href="/privacy" style={{ color: "inherit", opacity: 0.75 }}>Privacy Policy</a>
            <a href="/terms" style={{ color: "inherit", opacity: 0.75 }}>Terms of Service</a>
            <a href="mailto:support@pantherlawprep.com" style={{ color: "inherit", opacity: 0.75 }}>Contact</a>
            <a href="/admin/login" style={{ color: "inherit", opacity: 0.6 }}>Staff sign-in</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
