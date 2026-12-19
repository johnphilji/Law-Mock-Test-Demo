import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-shell app-canvas min-h-screen">
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <BrandLogo href="/" size={32} />
          <Link href="/login" className="text-sm font-semibold text-brand-700 hover:text-brand-900">
            Sign in
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <article className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card sm:p-10 [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:tracking-tight [&_h1]:text-slate-900 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-slate-900 [&_li]:mt-1.5 [&_p]:mt-3 [&_p]:leading-relaxed [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5 text-sm text-slate-600">
          {children}
        </article>
        <p className="mt-6 text-center text-xs text-slate-500">
          <Link href="/privacy" className="hover:text-slate-700">Privacy Policy</Link> ·{" "}
          <Link href="/terms" className="hover:text-slate-700">Terms of Service</Link> ·{" "}
          <a href="mailto:support@pantherlawprep.com" className="hover:text-slate-700">support@pantherlawprep.com</a>
        </p>
      </main>
    </div>
  );
}
