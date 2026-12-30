import Link from "next/link";
import { BrandLogo } from "@/components/ui/brand";

export default function NotFound() {
  return (
    <main className="bg-paper flex min-h-screen flex-col">
      <header className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-8">
        <BrandLogo href="/" size={30} />
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 pb-24 sm:px-8">
        <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-accent-600">Error 404</p>
        <h1 className="mt-4 max-w-xl font-display text-5xl font-semibold leading-[1.08] tracking-[-0.02em] text-brand-950">
          This page doesn&apos;t exist.
        </h1>
        <p className="mt-5 max-w-lg text-[17px] leading-[1.7] text-[#5b4f67]">
          The link may be old or mistyped. Head back to the home page or your dashboard.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <Link href="/" className="btn-brand rounded-md px-5 py-3 text-[15px] font-semibold">
            Go to home page
          </Link>
          <Link href="/dashboard" className="rounded-md border border-[#d9d3cb] bg-white px-5 py-3 text-[15px] font-semibold text-brand-900 hover:border-brand-300">
            Open dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
